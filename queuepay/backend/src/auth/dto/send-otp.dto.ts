import { IsString, MinLength, MaxLength } from 'class-validator';

export class SendOtpDto {
  @IsString()
  @MinLength(10)
  @MaxLength(15)
  phone!: string;
}