import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { AuthenticatedRequest, RequireRole } from '../auth/auth.guard';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../openapi/errors';
import { CommentDetails, StatusEvent, TaskDetails, TaskPage } from '../openapi/responses';
import { Role } from '../common/enums/role.enum';
import { TaskQueryDto } from './dto/task-query.dto';
import { AddCommentDto, ChangeStatusDto, CreateTaskDto, UpdateTaskDto } from './dto/task.dto';
import { TasksService } from './tasks.service';
import { TaskActivityService } from './task-activity.service';

@ApiTags('Tasks')
@ApiErrors(400, 401, 500)
@Controller('tasks')
export class TasksController {
  constructor(
    private readonly tasks: TasksService,
    private readonly activity: TaskActivityService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Search and filter visible tasks', description: 'Filters are combined. Total counts matching tasks across all pages.' })
  @ApiOkResponse({ type: TaskPage })
  list(@Req() req: AuthenticatedRequest, @Query() filters: TaskQueryDto) {
    return this.tasks.list(req.user, filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task and its current version' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: TaskDetails })
  @ApiErrors(404)
  detail(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.detail(req.user, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create an assigned task in To Do (manager only)' })
  @ApiCreatedResponse({ type: TaskDetails })
  @ApiErrors(403, 404, 422)
  @RequireRole(Role.MANAGER)
  create(@Req() req: AuthenticatedRequest, @Body() input: CreateTaskDto) {
    return this.tasks.create(req.user, input);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit or reassign a task (manager only)', description: 'Provide the current version and at least one change. The project stays fixed. Use the status endpoint to move the task.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: TaskDetails })
  @ApiErrors(403, 404, 409, 422)
  @RequireRole(Role.MANAGER)
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: UpdateTaskDto,
  ) {
    return this.tasks.update(req.user, id, input);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Change status and record an event',
    description: 'Start To Do tasks before completing them. In Progress can move to To Do or Done. Only managers can reopen Done tasks to In Progress.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: TaskDetails })
  @ApiErrors(403, 404, 409)
  changeStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: ChangeStatusDto,
  ) {
    return this.tasks.changeStatus(req.user, id, input);
  }

  @Get(':id/comments')
  @ApiOperation({ summary: 'List comments, oldest first' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [CommentDetails] })
  @ApiErrors(404)
  comments(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.activity.comments(req.user, id);
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Add a comment as the current user' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiCreatedResponse({ type: CommentDetails })
  @ApiErrors(403, 404)
  comment(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: AddCommentDto,
  ) {
    return this.activity.addComment(req.user, id, input.body);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'List status changes, newest version first' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [StatusEvent] })
  @ApiErrors(404)
  history(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.activity.history(req.user, id);
  }
}
