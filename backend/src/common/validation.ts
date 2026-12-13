import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsString, Length, NotContains, ValidateIf } from 'class-validator';

// Missing patch fields leave their previous values intact. Explicit nulls are invalid.
export function WhenProvided() {
  return ValidateIf((_object, value) => value !== undefined);
}

export function TrimmedText(max: number, min = 1) {
  return applyDecorators(
    Transform(({ value }) => typeof value === 'string' ? value.trim() : value),
    IsString(),
    NotContains('\0', { message: '$property cannot contain a null character.' }),
    Length(min, max),
  );
}
