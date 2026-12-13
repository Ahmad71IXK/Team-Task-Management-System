import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { TrimmedText, WhenProvided } from '../../common/validation';

@ApiSchema({ additionalProperties: false })
export class CreateProjectDto {
  @ApiProperty({ minLength: 1, maxLength: 120, example: 'Release planning' })
  @TrimmedText(120)
  name!: string;

  @ApiPropertyOptional({ maxLength: 5000, example: 'Coordinate the next release.' })
  @WhenProvided()
  @TrimmedText(5000, 0)
  description?: string;
}

@ApiSchema({ additionalProperties: false, minProperties: 1 })
export class UpdateProjectDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: 120 })
  @WhenProvided()
  @TrimmedText(120)
  name?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @WhenProvided()
  @TrimmedText(5000, 0)
  description?: string;
}
