import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  IsOptional,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator'

import { EmployeeRole } from '@prisma/client'

@ValidatorConstraint({ name: 'maxPasswordBytes', async: false })
class MaxPasswordBytesConstraint implements ValidatorConstraintInterface {
  validate (value: string): boolean {
    return typeof value === 'string' &&
      Buffer.byteLength(value, 'utf8') <= 72
  }

  defaultMessage (): string {
    return 'A password não pode ultrapassar 72 bytes.'
  }
}

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string

  @IsEmail()
  @IsNotEmpty()
  email: string

  @IsString()
  @MinLength(8)
  @Validate(MaxPasswordBytesConstraint)
  password: string

  @IsOptional()
  @IsEnum(EmployeeRole)
  role?: EmployeeRole
}