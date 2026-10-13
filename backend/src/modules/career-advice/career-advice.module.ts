import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CareerAdviceController } from './career-advice.controller';
import { CareerAdviceService } from './career-advice.service';
import { CareerSuggestion } from './entities/career-suggestion.entity';
import { AiModule } from '../ai/ai.module';
import { ResumeModule } from '../resume/resume.module';

@Module({
  imports: [TypeOrmModule.forFeature([CareerSuggestion]), AiModule, ResumeModule],
  controllers: [CareerAdviceController],
  providers: [CareerAdviceService],
  exports: [CareerAdviceService],
})
export class CareerAdviceModule {}
