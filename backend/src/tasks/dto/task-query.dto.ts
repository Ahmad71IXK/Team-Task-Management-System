import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsUUID, Max, Min } from 'class-validator';
import { TaskPriority } from '../../common/enums/task-priority.enum';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { TrimmedText, WhenProvided } from '../../common/validation';

const sortable = ['createdAt', 'updatedAt', 'deadline', 'priority', 'title'] as const;

function PageNumber() {
  return Transform(({ value }) =>
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value,
  );
}

export class TaskQueryDto {
  @WhenProvided()
  @TrimmedText(100, 0)
  q?: string;

  @WhenProvided()
  @IsUUID()
  projectId?: string;

  @WhenProvided()
  @IsUUID()
  assigneeId?: string;

  @WhenProvided()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @WhenProvided()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @WhenProvided()
  @IsIn(['true', 'false'])
  overdue?: 'true' | 'false';

  @IsIn(sortable)
  sortBy: typeof sortable[number] = 'createdAt';

  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';

  @PageNumber()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  page = 1;

  @PageNumber()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}
