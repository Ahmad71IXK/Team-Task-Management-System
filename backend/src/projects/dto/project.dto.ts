import { TrimmedText, WhenProvided } from '../../common/validation';

export class CreateProjectDto {
  @TrimmedText(120)
  name!: string;

  @WhenProvided()
  @TrimmedText(5000, 0)
  description?: string;
}

export class UpdateProjectDto {
  @WhenProvided()
  @TrimmedText(120)
  name?: string;

  @WhenProvided()
  @TrimmedText(5000, 0)
  description?: string;
}
