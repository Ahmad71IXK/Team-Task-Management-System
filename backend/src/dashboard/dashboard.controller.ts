import { Controller, Get, Req } from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/auth.guard';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  summary(@Req() req: AuthenticatedRequest) {
    return this.dashboard.summary(req.user);
  }
}
