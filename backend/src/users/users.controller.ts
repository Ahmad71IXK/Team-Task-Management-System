import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../openapi/errors';
import { NamedResource } from '../openapi/responses';
import { RequireRole } from '../auth/auth.guard';
import { Role } from '../common/enums/role.enum';
import { UsersService } from './users.service';

@ApiTags('Developers')
@Controller('developers')
@RequireRole(Role.MANAGER)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List developer accounts for project membership (manager only)' })
  @ApiOkResponse({ type: [NamedResource] })
  @ApiErrors(401, 403, 500)
  list() {
    return this.users.developers();
  }
}
