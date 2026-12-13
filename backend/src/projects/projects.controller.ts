import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Req,
} from '@nestjs/common';
import { AuthenticatedRequest, RequireRole } from '../auth/auth.guard';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../openapi/errors';
import { ProjectDetails, ProjectSummary } from '../openapi/responses';
import { Role } from '../common/enums/role.enum';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { ProjectsService } from './projects.service';

@ApiTags('Projects')
@ApiErrors(401, 500)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'List visible projects and progress' })
  @ApiOkResponse({ type: [ProjectSummary] })
  list(@Req() req: AuthenticatedRequest) {
    return this.projects.list(req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'View project details and members' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ProjectDetails })
  @ApiErrors(400, 404)
  detail(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.projects.detail(req.user, id);
  }

  @RequireRole(Role.MANAGER)
  @Post()
  @ApiOperation({ summary: 'Create a project without members (manager only)' })
  @ApiCreatedResponse({ type: ProjectDetails })
  @ApiErrors(400, 403)
  create(@Req() req: AuthenticatedRequest, @Body() input: CreateProjectDto) {
    return this.projects.create(req.user, input);
  }

  @RequireRole(Role.MANAGER)
  @Patch(':id')
  @ApiOperation({ summary: 'Edit a project (manager only)', description: 'Provide a name, description or both.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ProjectDetails })
  @ApiErrors(400, 403, 404)
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: UpdateProjectDto,
  ) {
    return this.projects.update(req.user, id, input);
  }

  @RequireRole(Role.MANAGER)
  @Put(':id/members/:developerId')
  @ApiOperation({ summary: 'Add a developer to the project (manager only)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiParam({ name: 'developerId', format: 'uuid' })
  @ApiNoContentResponse({ description: 'The developer belongs to this project, including on repeat requests.' })
  @ApiErrors(400, 403, 404, 422)
  @HttpCode(204)
  addMember(
    @Param('id', ParseUUIDPipe) projectId: string,
    @Param('developerId', ParseUUIDPipe) developerId: string,
  ) {
    return this.projects.addMember(projectId, developerId);
  }

  @RequireRole(Role.MANAGER)
  @Delete(':id/members/:developerId')
  @ApiOperation({ summary: 'Remove a developer (manager only)', description: 'Reassign all tasks first, including completed work.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiParam({ name: 'developerId', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Membership removed.' })
  @ApiErrors(400, 403, 404, 409)
  @HttpCode(204)
  removeMember(
    @Param('id', ParseUUIDPipe) projectId: string,
    @Param('developerId', ParseUUIDPipe) developerId: string,
  ) {
    return this.projects.removeMember(projectId, developerId);
  }
}
