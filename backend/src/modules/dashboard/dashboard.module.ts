import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Resume } from '../resume/entities/resume.entity';
import { Analysis } from '../analysis/entities/analysis.entity';
import { ATSResult } from '../ats/entities/ats-result.entity';
import { Comparison } from '../comparison/entities/comparison.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Resume, Analysis, ATSResult, Comparison])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
