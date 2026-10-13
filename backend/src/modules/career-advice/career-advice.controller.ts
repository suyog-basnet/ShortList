import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CareerAdviceService } from './career-advice.service';
import { CreateCareerAdviceDto } from './dto/create-career-advice.dto';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('career-advice')
@Controller('career-advice')
export class CareerAdviceController {
  constructor(private readonly careerAdviceService: CareerAdviceService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCareerAdviceDto) {
    return this.careerAdviceService.create(user.id, dto);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.careerAdviceService.findOne(user.id, id);
  }
}
