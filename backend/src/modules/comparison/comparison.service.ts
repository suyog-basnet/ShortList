import { Injectable, Logger, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comparison } from './entities/comparison.entity';
import { CreateComparisonDto } from './dto/create-comparison.dto';
import { AiService } from '../ai/ai.service';
import { ResumeService } from '../resume/resume.service';
import { JobDescriptionService } from '../job-description/job-description.service';
import { HistoryService } from '../history/history.service';
import { isStaleProcessing } from '../../common/utils/stale';

@Injectable()
export class ComparisonService {
  private readonly logger = new Logger(ComparisonService.name);

  constructor(
    @InjectRepository(Comparison) private readonly comparisonRepo: Repository<Comparison>,
    private readonly ai: AiService,
    private readonly resumes: ResumeService,
    private readonly jobs: JobDescriptionService,
    private readonly history: HistoryService,
  ) {}

  /** Starts a resume-vs-JD comparison; returns immediately ("processing"). Poll GET /comparison/:id. */
  async create(userId: string, dto: CreateComparisonDto) {
    this.ai.assertConfigured();
    const resume = await this.resumes.getEntityForUser(userId, dto.resumeId);
    const job = await this.jobs.getEntityForUser(userId, dto.jobDescriptionId);
    if (!resume.extractedText) throw new UnprocessableEntityException('This resume has no extracted text');

    const comparison = await this.comparisonRepo.save(
      this.comparisonRepo.create({ resumeId: resume.id, jobDescriptionId: job.id, status: 'processing' }),
    );
    void this.process(comparison.id, userId, resume.id, resume.extractedText, job.extractedText);
    return comparison;
  }

  private async process(id: string, userId: string, resumeId: string, resumeText: string, jdText: string) {
    try {
      const r = await this.ai.compareResumeToJob(resumeText, jdText);
      await this.comparisonRepo.update(id, {
        status: 'completed',
        overallMatchScore: r.overallMatchScore,
        matchingSkills: r.matchingSkills,
        missingSkills: r.missingSkills,
        missingKeywords: r.missingKeywords,
        suggestedKeywords: r.suggestedKeywords,
        recommendedCertifications: r.recommendedCertifications,
        recommendedProjects: r.recommendedProjects,
        relevantTechnologies: r.relevantTechnologies,
        educationMatch: r.educationMatch,
        experienceMatch: r.experienceMatch,
        softSkillsMatch: r.softSkillsMatch,
        technicalSkillsMatch: r.technicalSkillsMatch,
        categoryDetails: r.categoryDetails,
      });
      await this.history.record(userId, resumeId, 'comparison', id, r.overallMatchScore).catch((e) =>
        this.logger.warn(`Could not record history for comparison ${id}: ${e.message}`),
      );
    } catch (err) {
      this.logger.error(`Comparison ${id} failed: ${(err as Error).message}`);
      await this.comparisonRepo.update(id, { status: 'failed' }).catch(() => undefined);
    }
  }

  async findOne(userId: string, id: string) {
    const comparison = await this.comparisonRepo.findOne({ where: { id, resume: { userId } } });
    if (!comparison) throw new NotFoundException('Comparison not found');
    if (isStaleProcessing(comparison)) {
      await this.comparisonRepo.update(comparison.id, { status: 'failed' });
      comparison.status = 'failed';
    }
    return comparison;
  }
}
