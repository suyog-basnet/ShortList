import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HistoryController } from './history.controller';
import { HistoryService } from './history.service';
import { ResumeHistory } from './entities/resume-history.entity';
import { Analysis } from '../analysis/entities/analysis.entity';
import { ATSResult } from '../ats/entities/ats-result.entity';
import { Comparison } from '../comparison/entities/comparison.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ResumeHistory, Analysis, ATSResult, Comparison])],
  controllers: [HistoryController],
  providers: [HistoryService],
  exports: [HistoryService],
})
export class HistoryModule {}
