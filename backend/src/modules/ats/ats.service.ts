import { Injectable, Logger, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ATSResult } from './entities/ats-result.entity';
import { CreateAtsDto } from './dto/create-ats.dto';
import { AiService } from '../ai/ai.service';
import { ResumeService } from '../resume/resume.service';
import { HistoryService } from '../history/history.service';
import { isStaleProcessing } from '../../common/utils/stale';

@Injectable()
export class AtsService {
  private readonly logger = new Logger(AtsService.name);

  constructor(
    @InjectRepository(ATSResult) private readonly atsRepo: Repository<ATSResult>,
    private readonly ai: AiService,
    private readonly resumes: ResumeService,
    private readonly history: HistoryService,
  ) {}

  /** Starts an ATS review; returns immediately ("processing"), the client polls GET /ats/:id. */
  async create(userId: string, dto: CreateAtsDto) {
    this.ai.assertConfigured();
    const resume = await this.resumes.getEntityForUser(userId, dto.resumeId);
    if (!resume.extractedText) throw new UnprocessableEntityException('This resume has no extracted text');

    const result = await this.atsRepo.save(this.atsRepo.create({ resumeId: resume.id, status: 'processing' }));
    void this.process(result.id, userId, resume.id, resume.extractedText);
    return result;
  }

  private async process(id: string, userId: string, resumeId: string, resumeText: string) {
    try {
      const r = await this.ai.scoreATS(resumeText);
      await this.atsRepo.update(id, {
        status: 'completed',
        atsScore: r.atsScore,
        reasoning: r.reasoning,
        strongKeywords: r.strongKeywords,
        missingKeywords: r.missingKeywords,
        sectionsDetected: r.sectionsDetected,
        sectionsMissing: r.sectionsMissing,
        keywordDensity: r.keywordDensity,
        suggestions: r.suggestions,
      });
      await this.history.record(userId, resumeId, 'ats', id, r.atsScore).catch((e) =>
        this.logger.warn(`Could not record history for ATS result ${id}: ${e.message}`),
      );
    } catch (err) {
      this.logger.error(`ATS review ${id} failed: ${(err as Error).message}`);
      await this.atsRepo.update(id, { status: 'failed' }).catch(() => undefined);
    }
  }

  async findOne(userId: string, id: string) {
    const result = await this.atsRepo.findOne({ where: { id, resume: { userId } } });
    if (!result) throw new NotFoundException('ATS result not found');
    return this.failIfStale(result);
  }

  async findLatestForResume(userId: string, resumeId: string) {
    await this.resumes.assertOwnedBy(userId, resumeId);
    const result = await this.atsRepo.findOne({ where: { resumeId }, order: { createdAt: 'DESC' } });
    if (!result) throw new NotFoundException('No ATS result found for this resume');
    return this.failIfStale(result);
  }

  private async failIfStale(result: ATSResult): Promise<ATSResult> {
    if (isStaleProcessing(result)) {
      await this.atsRepo.update(result.id, { status: 'failed' });
      result.status = 'failed';
    }
    return result;
  }
}
