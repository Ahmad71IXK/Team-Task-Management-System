import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiPropertyOptional({ maxLength: 100, description: 'Literal case-insensitive search in title and description.' })
  @WhenProvided()
  @TrimmedText(100, 0)
  q?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @WhenProvided()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @WhenProvided()
  @IsUUID()
  assigneeId?: string;

  @ApiPropertyOptional({ enum: TaskStatus })
  @WhenProvided()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskPriority })
  @WhenProvided()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiPropertyOptional({ type: Boolean, description: 'When true, only unfinished tasks past their deadline.' })
  @WhenProvided()
  @IsIn(['true', 'false'])
  overdue?: 'true' | 'false';

  @ApiPropertyOptional({ enum: [...sortable], default: 'createdAt' })
  @IsIn(sortable)
  sortBy: typeof sortable[number] = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 2147483647, default: 1 })
  @PageNumber()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  page = 1;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 100, default: 20 })
  @PageNumber()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}
