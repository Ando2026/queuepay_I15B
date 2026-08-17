import { IsString, IsNumber, Min, Max } from 'class-validator';

export class DepositDto {
  @IsNumber()
  @Min(1000)
  @Max(20000)
  amount!: number;

  @IsString()
  operator!: 'MVola' | 'OrangeMoney';
}