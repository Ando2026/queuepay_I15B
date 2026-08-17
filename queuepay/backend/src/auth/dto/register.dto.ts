import { IsString, MinLength, MaxLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  firstName!: string;

  @IsString()
  lastName!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(15)
  phone!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}