import { IsString, IsOptional } from 'class-validator';

export class SearchServiceDto {
  @IsString()
  @IsOptional()
  query?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  city?: string;
}