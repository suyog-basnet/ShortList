import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InterviewController } from './interview.controller';
import { InterviewService } from './interview.service';
import { InterviewQuestion } from './entities/interview-question.entity';
import { AiModule } from '../ai/ai.module';
import { ResumeModule } from '../resume/resume.module';
import { JobDescriptionModule } from '../job-description/job-description.module';

@Module({
  imports: [TypeOrmModule.forFeature([InterviewQuestion]), AiModule, ResumeModule, JobDescriptionModule],
  controllers: [InterviewController],
  providers: [InterviewService],
  exports: [InterviewService],
})
export class InterviewModule {}
