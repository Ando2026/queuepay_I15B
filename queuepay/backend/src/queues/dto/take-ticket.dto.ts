import { IsOptional, IsIn } from 'class-validator';

export class TakeTicketDto {
  @IsOptional()
  @IsIn(['WALLET', 'EXTERNAL'])
  paymentMethod?: 'WALLET' | 'EXTERNAL';
}