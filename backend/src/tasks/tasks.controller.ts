import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { AuthenticatedRequest, RequireRole } from '../auth/auth.guard';
import { Role } from '../common/enums/role.enum';
import { TaskQueryDto } from './dto/task-query.dto';
import { AddCommentDto, ChangeStatusDto, CreateTaskDto, UpdateTaskDto } from './dto/task.dto';
import { TasksService } from './tasks.service';
import { TaskActivityService } from './task-activity.service';

@Controller('tasks')
export class TasksController {
  constructor(
    private readonly tasks: TasksService,
    private readonly activity: TaskActivityService,
  ) {}

  @Get()
  list(@Req() req: AuthenticatedRequest, @Query() filters: TaskQueryDto) {
    return this.tasks.list(req.user, filters);
  }

  @Get(':id')
  detail(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.detail(req.user, id);
  }

  @Post()
  @RequireRole(Role.MANAGER)
  create(@Req() req: AuthenticatedRequest, @Body() input: CreateTaskDto) {
    return this.tasks.create(req.user, input);
  }

  @Patch(':id')
  @RequireRole(Role.MANAGER)
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: UpdateTaskDto,
  ) {
    return this.tasks.update(req.user, id, input);
  }

  @Patch(':id/status')
  changeStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: ChangeStatusDto,
  ) {
    return this.tasks.changeStatus(req.user, id, input);
  }

  @Get(':id/comments')
  comments(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.activity.comments(req.user, id);
  }

  @Post(':id/comments')
  comment(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: AddCommentDto,
  ) {
    return this.activity.addComment(req.user, id, input.body);
  }

  @Get(':id/history')
  history(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.activity.history(req.user, id);
  }
}
