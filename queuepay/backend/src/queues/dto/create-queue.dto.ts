import { IsString, IsInt, IsOptional, Min, Max } from 'class-validator';

export class CreateQueueDto {
  @IsString()
  serviceId!: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  capacity?: number;

  @IsString()
  @IsOptional()
  priority?: 'STANDARD' | 'URGENT' | 'VIP';

  @IsString()
  @IsOptional()
  agentId?: string;
}