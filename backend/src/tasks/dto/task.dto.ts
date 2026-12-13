import { applyDecorators } from '@nestjs/common';
import { IsDateString, IsEnum, IsInt, IsUUID, Matches, Min } from 'class-validator';
import { TaskPriority } from '../../common/enums/task-priority.enum';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { TrimmedText, WhenProvided } from '../../common/validation';

function Deadline() {
  return applyDecorators(
    IsDateString({ strict: true, strictSeparator: true }),
    Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/, {
      message: 'deadline must include a time and a UTC offset.',
    }),
  );
}

export class CreateTaskDto {
  @IsUUID()
  projectId!: string;

  @IsUUID()
  assigneeId!: string;

  @TrimmedText(160)
  title!: string;

  @TrimmedText(5000)
  description!: string;

  @IsEnum(TaskPriority)
  priority!: TaskPriority;

  @Deadline()
  deadline!: string;
}

class VersionedChange {
  @IsInt()
  @Min(1)
  version!: number;
}

export class UpdateTaskDto extends VersionedChange {
  @WhenProvided()
  @IsUUID()
  assigneeId?: string;

  @WhenProvided()
  @TrimmedText(160)
  title?: string;

  @WhenProvided()
  @TrimmedText(5000)
  description?: string;

  @WhenProvided()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @WhenProvided()
  @Deadline()
  deadline?: string;
}

export class ChangeStatusDto extends VersionedChange {
  @IsEnum(TaskStatus)
  status!: TaskStatus;
}

export class AddCommentDto {
  @TrimmedText(2000)
  body!: string;
}
