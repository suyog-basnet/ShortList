import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ComparisonController } from './comparison.controller';
import { ComparisonService } from './comparison.service';
import { Comparison } from './entities/comparison.entity';
import { AiModule } from '../ai/ai.module';
import { ResumeModule } from '../resume/resume.module';
import { JobDescriptionModule } from '../job-description/job-description.module';
import { HistoryModule } from '../history/history.module';

@Module({
  imports: [TypeOrmModule.forFeature([Comparison]), AiModule, ResumeModule, JobDescriptionModule, HistoryModule],
  controllers: [ComparisonController],
  providers: [ComparisonService],
  exports: [ComparisonService],
})
export class ComparisonModule {}
