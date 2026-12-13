import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../common/enums/role.enum';
import { TaskPriority } from '../common/enums/task-priority.enum';
import { TaskStatus } from '../common/enums/task-status.enum';

// Public projections deliberately omit database-only fields such as password and token hashes.
const uuid = { type: 'string', format: 'uuid' } as const;
const timestamp = { type: 'string', format: 'date-time' } as const;
const count = { type: 'integer', minimum: 0 } as const;

export class ApiError {
  @ApiProperty({ example: 'BAD_REQUEST' }) code!: string;
  @ApiProperty({ example: 'Provide at least one field to update.' }) message!: string;
  @ApiPropertyOptional({ type: 'object', additionalProperties: { type: 'string' } })
  fields?: Record<string, string>;
  @ApiPropertyOptional(uuid) requestId?: string;
}

export class NamedResource {
  @ApiProperty(uuid) id!: string;
  @ApiProperty() name!: string;
}

export class CurrentUser extends NamedResource {
  @ApiProperty({ format: 'email' }) email!: string;
  @ApiProperty({ enum: Role }) role!: Role;
}

class TaskCounts {
  @ApiProperty(count) totalTasks!: number;
  @ApiProperty(count) completed!: number;
  @ApiProperty({ ...count, description: 'Tasks in To Do.' }) pending!: number;
  @ApiProperty(count) inProgress!: number;
  @ApiProperty({ ...count, description: 'Unfinished tasks past their deadline.' }) overdue!: number;
}

export class ProjectSummary extends TaskCounts {
  @ApiProperty(uuid) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty(timestamp) createdAt!: string;
  @ApiProperty(timestamp) updatedAt!: string;
  @ApiProperty({ ...count, maximum: 100, description: 'Percentage of visible tasks completed, or 0 for an empty project.' })
  completionPercentage!: number;
}

export class ProjectDetails extends ProjectSummary {
  @ApiProperty({ type: [NamedResource] }) members!: NamedResource[];
}

export class DashboardSummary extends TaskCounts {
  @ApiProperty(count) totalProjects!: number;
  @ApiProperty({ type: [ProjectSummary] }) projects!: ProjectSummary[];
}

export class TaskDetails {
  @ApiProperty(uuid) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() description!: string;
  @ApiProperty(uuid) projectId!: string;
  @ApiProperty() project!: NamedResource;
  @ApiProperty(uuid) assigneeId!: string;
  @ApiProperty() assignee!: NamedResource;
  @ApiProperty({ enum: TaskStatus }) status!: TaskStatus;
  @ApiProperty({ enum: TaskPriority }) priority!: TaskPriority;
  @ApiProperty(timestamp) deadline!: string;
  @ApiProperty({ type: 'integer', minimum: 1 }) version!: number;
  @ApiProperty(timestamp) createdAt!: string;
  @ApiProperty(timestamp) updatedAt!: string;
}

export class TaskPage {
  @ApiProperty({ type: [TaskDetails] }) items!: TaskDetails[];
  @ApiProperty({ type: 'integer', minimum: 1 }) page!: number;
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 100 }) pageSize!: number;
  @ApiProperty({ ...count, description: 'All matching tasks before pagination.' }) total!: number;
}

export class CommentDetails {
  @ApiProperty(uuid) id!: string;
  @ApiProperty(uuid) taskId!: string;
  @ApiProperty(uuid) authorId!: string;
  @ApiProperty() author!: NamedResource;
  @ApiProperty() body!: string;
  @ApiProperty(timestamp) createdAt!: string;
}

export class StatusEvent {
  @ApiProperty(uuid) id!: string;
  @ApiProperty(uuid) taskId!: string;
  @ApiProperty(uuid) actorId!: string;
  @ApiProperty() actor!: NamedResource;
  @ApiProperty({ enum: TaskStatus }) fromStatus!: TaskStatus;
  @ApiProperty({ enum: TaskStatus }) toStatus!: TaskStatus;
  @ApiProperty({ type: 'integer', minimum: 2 }) taskVersion!: number;
  @ApiProperty(timestamp) changedAt!: string;
}
