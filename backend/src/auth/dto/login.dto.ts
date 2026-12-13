import { Transform } from 'class-transformer';
import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsEmail, IsString, Length } from 'class-validator';

@ApiSchema({ additionalProperties: false })
export class LoginDto {
  @ApiProperty({ format: 'email', example: 'manager@example.test', maxLength: 254 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  @Length(3, 254)
  email!: string;

  @ApiProperty({ format: 'password', writeOnly: true, minLength: 1, maxLength: 128, description: 'Use your configured demo password for seeded accounts.' })
  @IsString()
  @Length(1, 128)
  password!: string;
}
