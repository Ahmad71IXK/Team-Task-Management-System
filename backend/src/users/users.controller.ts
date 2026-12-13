import { Controller, Get } from '@nestjs/common';
import { RequireRole } from '../auth/auth.guard';
import { Role } from '../common/enums/role.enum';
import { UsersService } from './users.service';

@Controller('developers')
@RequireRole(Role.MANAGER)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list() {
    return this.users.developers();
  }
}
