import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from './auth/auth.guard';
import { ApiErrors } from './openapi/errors';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly db: DataSource) {}

  @Public(true)
  @Get()
  @ApiOperation({ summary: 'Check database and schema availability', security: [] })
  @ApiOkResponse({ schema: {
    type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['ok'] } },
  } })
  @ApiErrors(503)
  async check() {
    try {
      await this.db.query('SELECT 1 FROM tasks LIMIT 1');
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException('Service is not ready.');
    }
  }
}
