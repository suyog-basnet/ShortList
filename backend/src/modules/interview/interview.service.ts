import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InterviewQuestion } from './entities/interview-question.entity';
import { CreateInterviewDto } from './dto/create-interview.dto';
import { AiService } from '../ai/ai.service';
import { ResumeService } from '../resume/resume.service';
import { JobDescriptionService } from '../job-description/job-description.service';

@Injectable()
export class InterviewService {
  constructor(
    @InjectRepository(InterviewQuestion) private readonly interviewRepo: Repository<InterviewQuestion>,
    private readonly ai: AiService,
    private readonly resumes: ResumeService,
    private readonly jobs: JobDescriptionService,
  ) {}

  /** Generates a batch of interview questions tailored to the resume (and optional JD). */
  async create(userId: string, dto: CreateInterviewDto) {
    this.ai.assertConfigured();
    const resumeText = await this.resumes.getTextForUser(userId, dto.resumeId);
    const jobText = dto.jobDescriptionId
      ? (await this.jobs.getEntityForUser(userId, dto.jobDescriptionId)).extractedText
      : undefined;

    const questions = await this.ai.generateInterviewQuestions(resumeText, jobText, {
      difficulty: dto.difficulty,
      category: dto.category,
    });

    // If the caller pinned a category/difficulty, enforce it even if the model drifted.
    return this.interviewRepo.save(
      questions.map((q) =>
        this.interviewRepo.create({
          resumeId: dto.resumeId,
          jobDescriptionId: dto.jobDescriptionId ?? null,
          category: dto.category ?? q.category,
          difficulty: dto.difficulty ?? q.difficulty,
          question: q.question,
          suggestedAnswerNotes: q.suggestedAnswerNotes || null,
        }),
      ),
    );
  }

  async findAllForResume(userId: string, resumeId: string) {
    await this.resumes.assertOwnedBy(userId, resumeId);
    return this.interviewRepo.find({ where: { resumeId }, order: { createdAt: 'DESC' }, take: 200 });
  }
}
