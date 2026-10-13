import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AtsController } from './ats.controller';
import { AtsService } from './ats.service';
import { ATSResult } from './entities/ats-result.entity';
import { AiModule } from '../ai/ai.module';
import { ResumeModule } from '../resume/resume.module';
import { HistoryModule } from '../history/history.module';

@Module({
  imports: [TypeOrmModule.forFeature([ATSResult]), AiModule, ResumeModule, HistoryModule],
  controllers: [AtsController],
  providers: [AtsService],
  exports: [AtsService],
})
export class AtsModule {}
