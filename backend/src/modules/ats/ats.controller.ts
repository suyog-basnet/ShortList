import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AtsService } from './ats.service';
import { CreateAtsDto } from './dto/create-ats.dto';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('ats')
@Controller('ats')
export class AtsController {
  constructor(private readonly atsService: AtsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAtsDto) {
    return this.atsService.create(user.id, dto);
  }

  @Get('resume/:resumeId')
  findLatestForResume(@CurrentUser() user: AuthUser, @Param('resumeId', ParseUUIDPipe) resumeId: string) {
    return this.atsService.findLatestForResume(user.id, resumeId);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.atsService.findOne(user.id, id);
  }
}
