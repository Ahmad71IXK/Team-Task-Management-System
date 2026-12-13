import { Controller, Get, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../openapi/errors';
import { DashboardSummary } from '../openapi/responses';
import { AuthenticatedRequest } from '../auth/auth.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @ApiOperation({
    summary: 'Get task totals and completion by project',
    description: 'Managers see all work. Developer totals count only their own tasks, including projects with no current assignments.',
  })
  @ApiOkResponse({ type: DashboardSummary })
  @ApiErrors(401, 500)
  summary(@Req() req: AuthenticatedRequest) {
    return this.dashboard.summary(req.user);
  }
}
