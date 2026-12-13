import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Req,
} from '@nestjs/common';
import { AuthenticatedRequest, RequireRole } from '../auth/auth.guard';
import { Role } from '../common/enums/role.enum';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { ProjectsService } from './projects.service';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    return this.projects.list(req.user);
  }

  @Get(':id')
  detail(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.projects.detail(req.user, id);
  }

  @RequireRole(Role.MANAGER)
  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() input: CreateProjectDto) {
    return this.projects.create(req.user, input);
  }

  @RequireRole(Role.MANAGER)
  @Patch(':id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: UpdateProjectDto,
  ) {
    return this.projects.update(req.user, id, input);
  }

  @RequireRole(Role.MANAGER)
  @Put(':id/members/:developerId')
  @HttpCode(204)
  addMember(
    @Param('id', ParseUUIDPipe) projectId: string,
    @Param('developerId', ParseUUIDPipe) developerId: string,
  ) {
    return this.projects.addMember(projectId, developerId);
  }

  @RequireRole(Role.MANAGER)
  @Delete(':id/members/:developerId')
  @HttpCode(204)
  removeMember(
    @Param('id', ParseUUIDPipe) projectId: string,
    @Param('developerId', ParseUUIDPipe) developerId: string,
  ) {
    return this.projects.removeMember(projectId, developerId);
  }
}
