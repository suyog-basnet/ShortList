import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoverLetterController } from './cover-letter.controller';
import { CoverLetterService } from './cover-letter.service';
import { CoverLetter } from './entities/cover-letter.entity';
import { AiModule } from '../ai/ai.module';
import { ResumeModule } from '../resume/resume.module';
import { JobDescriptionModule } from '../job-description/job-description.module';

@Module({
  imports: [TypeOrmModule.forFeature([CoverLetter]), AiModule, ResumeModule, JobDescriptionModule],
  controllers: [CoverLetterController],
  providers: [CoverLetterService],
  exports: [CoverLetterService],
})
export class CoverLetterModule {}
