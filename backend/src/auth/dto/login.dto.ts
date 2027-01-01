import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator'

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

export class LoginDto {
  @IsEmail()
  email: string

  @IsString()
  @IsNotEmpty()
  @Validate(MaxPasswordBytesConstraint)
  password: string
}