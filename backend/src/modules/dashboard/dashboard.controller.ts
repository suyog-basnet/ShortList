import { Controller, Get, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  getSummary(@CurrentUser() user: AuthUser) {
    return this.dashboardService.getSummary(user.id);
  }

  @Get('trends')
  @ApiQuery({ name: 'range', required: false, enum: ['7d', '30d', '90d', 'all'] })
  getTrends(@CurrentUser() user: AuthUser, @Query('range') range = '30d') {
    return this.dashboardService.getTrends(user.id, range);
  }
}
