import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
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

@ApiSchema({ additionalProperties: false })
export class CreateTaskDto {
  @ApiProperty({ format: 'uuid', example: '00000000-0000-4000-8000-000000000011' })
  @IsUUID()
  projectId!: string;

  @ApiProperty({ format: 'uuid', example: '00000000-0000-4000-8000-000000000002', description: 'Must be a developer on the project.' })
  @IsUUID()
  assigneeId!: string;

  @ApiProperty({ minLength: 1, maxLength: 160, example: 'Check release notes' })
  @TrimmedText(160)
  title!: string;

  @ApiProperty({ minLength: 1, maxLength: 5000, example: 'Verify links before publication.' })
  @TrimmedText(5000)
  description!: string;

  @ApiProperty({ enum: TaskPriority, example: TaskPriority.MEDIUM })
  @IsEnum(TaskPriority)
  priority!: TaskPriority;

  @ApiProperty({ format: 'date-time', example: '2027-01-15T16:00:00+02:00' })
  @Deadline()
  deadline!: string;
}

class VersionedChange {
  @ApiProperty({ type: 'integer', minimum: 1, example: 1, description: 'Latest version returned by the server.' })
  @IsInt()
  @Min(1)
  version!: number;
}

@ApiSchema({ additionalProperties: false, minProperties: 2, example: { version: 1, priority: 'HIGH' } })
export class UpdateTaskDto extends VersionedChange {
  @ApiPropertyOptional({ format: 'uuid', description: 'Another developer on the same project.' })
  @WhenProvided()
  @IsUUID()
  assigneeId?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 160 })
  @WhenProvided()
  @TrimmedText(160)
  title?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 5000 })
  @WhenProvided()
  @TrimmedText(5000)
  description?: string;

  @ApiPropertyOptional({ enum: TaskPriority })
  @WhenProvided()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiPropertyOptional({ format: 'date-time' })
  @WhenProvided()
  @Deadline()
  deadline?: string;
}

@ApiSchema({ additionalProperties: false })
export class ChangeStatusDto extends VersionedChange {
  @ApiProperty({ enum: TaskStatus, example: TaskStatus.IN_PROGRESS })
  @IsEnum(TaskStatus)
  status!: TaskStatus;
}

@ApiSchema({ additionalProperties: false })
export class AddCommentDto {
  @ApiProperty({ minLength: 1, maxLength: 2000, example: 'All links checked.' })
  @TrimmedText(2000)
  body!: string;
}
