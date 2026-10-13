import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CareerSuggestion } from './entities/career-suggestion.entity';
import { CreateCareerAdviceDto } from './dto/create-career-advice.dto';
import { AiService } from '../ai/ai.service';
import { ResumeService } from '../resume/resume.service';

@Injectable()
export class CareerAdviceService {
  constructor(
    @InjectRepository(CareerSuggestion) private readonly careerSuggestionRepo: Repository<CareerSuggestion>,
    private readonly ai: AiService,
    private readonly resumes: ResumeService,
  ) {}

  async create(userId: string, dto: CreateCareerAdviceDto) {
    this.ai.assertConfigured();
    const resumeText = await this.resumes.getTextForUser(userId, dto.resumeId);
    const advice = await this.ai.generateCareerAdvice(resumeText);
    return this.careerSuggestionRepo.save(
      this.careerSuggestionRepo.create({
        userId,
        resumeId: dto.resumeId,
        missingSkills: advice.missingSkills,
        recommendedCourses: advice.recommendedCourses,
        recommendedCertifications: advice.recommendedCertifications,
        technologiesToLearn: advice.technologiesToLearn,
        suggestedCareerPath: advice.suggestedCareerPath,
      }),
    );
  }

  async findOne(userId: string, id: string) {
    const advice = await this.careerSuggestionRepo.findOne({ where: { id, userId } });
    if (!advice) throw new NotFoundException('Career advice not found');
    return advice;
  }
}
