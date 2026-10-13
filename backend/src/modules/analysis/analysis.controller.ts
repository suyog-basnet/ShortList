import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AnalysisService } from './analysis.service';
import { CreateAnalysisDto, RewriteDto } from './dto/create-analysis.dto';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';

// LLM calls cost money: cap how fast one client can trigger them.
const AI_LIMIT = { default: { limit: 10, ttl: 60_000 } };

@ApiTags('analysis')
@Controller('analysis')
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Post()
  @Throttle(AI_LIMIT)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAnalysisDto) {
    return this.analysisService.create(user.id, dto);
  }

  @Get('resume/:resumeId')
  findLatestForResume(@CurrentUser() user: AuthUser, @Param('resumeId', ParseUUIDPipe) resumeId: string) {
    return this.analysisService.findLatestForResume(user.id, resumeId);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.analysisService.findOne(user.id, id);
  }

  @Post(':id/rewrite')
  @Throttle(AI_LIMIT)
  rewrite(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RewriteDto) {
    return this.analysisService.rewrite(user.id, id, dto.sections);
  }
}
