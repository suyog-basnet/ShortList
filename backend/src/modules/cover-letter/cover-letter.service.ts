import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CoverLetter } from './entities/cover-letter.entity';
import { CreateCoverLetterDto } from './dto/create-cover-letter.dto';
import { AiService } from '../ai/ai.service';
import { ResumeService } from '../resume/resume.service';
import { JobDescriptionService } from '../job-description/job-description.service';

@Injectable()
export class CoverLetterService {
  constructor(
    @InjectRepository(CoverLetter) private readonly coverLetterRepo: Repository<CoverLetter>,
    private readonly ai: AiService,
    private readonly resumes: ResumeService,
    private readonly jobs: JobDescriptionService,
  ) {}

  async create(userId: string, dto: CreateCoverLetterDto) {
    this.ai.assertConfigured();
    const resumeText = await this.resumes.getTextForUser(userId, dto.resumeId);
    const jobText = dto.jobDescriptionId
      ? (await this.jobs.getEntityForUser(userId, dto.jobDescriptionId)).extractedText
      : undefined;

    const content = await this.ai.generateCoverLetter(resumeText, jobText, dto.companyName, dto.roleTitle, dto.tone);

    return this.coverLetterRepo.save(
      this.coverLetterRepo.create({
        resumeId: dto.resumeId,
        jobDescriptionId: dto.jobDescriptionId ?? null,
        companyName: dto.companyName,
        roleTitle: dto.roleTitle,
        tone: dto.tone,
        content,
      }),
    );
  }

  async findOne(userId: string, id: string) {
    const letter = await this.coverLetterRepo.findOne({ where: { id, resume: { userId } } });
    if (!letter) throw new NotFoundException('Cover letter not found');
    return letter;
  }
}
