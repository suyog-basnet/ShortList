import { Injectable, Logger, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Analysis } from './entities/analysis.entity';
import { CreateAnalysisDto } from './dto/create-analysis.dto';
import { AiService } from '../ai/ai.service';
import { ResumeService } from '../resume/resume.service';
import { HistoryService } from '../history/history.service';
import { isStaleProcessing } from '../../common/utils/stale';

const toResponse = (a: Analysis) => {
  const { rawAiResponse: _omit, ...rest } = a;
  return rest;
};

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);

  constructor(
    @InjectRepository(Analysis) private readonly analysisRepo: Repository<Analysis>,
    private readonly ai: AiService,
    private readonly resumes: ResumeService,
    private readonly history: HistoryService,
  ) {}

  /**
   * Starts an analysis. Returns immediately with status "processing"; the LLM call runs in the
   * background and the client polls GET /analysis/:id until it is "completed" or "failed".
   */
  async create(userId: string, dto: CreateAnalysisDto) {
    this.ai.assertConfigured();
    const resume = await this.resumes.getEntityForUser(userId, dto.resumeId);
    if (!resume.extractedText) throw new UnprocessableEntityException('This resume has no extracted text');

    const analysis = await this.analysisRepo.save(
      this.analysisRepo.create({ resumeId: resume.id, status: 'processing' }),
    );
    void this.process(analysis.id, userId, resume.id, resume.extractedText);
    return toResponse(analysis);
  }

  private async process(id: string, userId: string, resumeId: string, resumeText: string) {
    try {
      const r = await this.ai.analyzeResume(resumeText);
      await this.analysisRepo.update(id, {
        status: 'completed',
        grammarScore: r.grammarScore,
        readabilityScore: r.readabilityScore,
        professionalismScore: r.professionalismScore,
        overallScore: r.overallScore,
        strengths: r.strengths,
        weaknesses: r.weaknesses,
        weakBulletPoints: r.weakBulletPoints,
        repeatedWords: r.repeatedWords,
        formattingSuggestions: r.formattingSuggestions,
        // jsonb column: TypeORM's update() typing can't express arbitrary JSON, the value is plain JSON.
        rawAiResponse: r as never,
      });
      await this.history.record(userId, resumeId, 'analysis', id, r.overallScore).catch((e) =>
        this.logger.warn(`Could not record history for analysis ${id}: ${e.message}`),
      );
    } catch (err) {
      this.logger.error(`Analysis ${id} failed: ${(err as Error).message}`);
      await this.analysisRepo.update(id, { status: 'failed' }).catch(() => undefined);
    }
  }

  async findOne(userId: string, id: string) {
    const analysis = await this.analysisRepo.findOne({ where: { id, resume: { userId } } });
    if (!analysis) throw new NotFoundException('Analysis not found');
    return toResponse(await this.failIfStale(analysis));
  }

  async findLatestForResume(userId: string, resumeId: string) {
    await this.resumes.assertOwnedBy(userId, resumeId);
    const analysis = await this.analysisRepo.findOne({ where: { resumeId }, order: { createdAt: 'DESC' } });
    if (!analysis) throw new NotFoundException('No analysis found for this resume');
    return toResponse(await this.failIfStale(analysis));
  }

  /** Rewrites snippets (typically the weak bullet points from an analysis) with stronger wording. */
  async rewrite(userId: string, analysisId: string, sections: string[]) {
    this.ai.assertConfigured();
    await this.findOne(userId, analysisId); // ownership check
    const rewrites = await this.ai.rewriteResumeSections(sections);
    return { rewrites };
  }

  private async failIfStale(analysis: Analysis): Promise<Analysis> {
    if (isStaleProcessing(analysis)) {
      await this.analysisRepo.update(analysis.id, { status: 'failed' });
      analysis.status = 'failed';
    }
    return analysis;
  }
}
