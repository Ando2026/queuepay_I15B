import { IsString, MinLength, MaxLength } from 'class-validator';

export class VerifyOtpDto {
  @IsString()
  @MinLength(10)
  @MaxLength(15)
  phone!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(6)
  code!: string;
}