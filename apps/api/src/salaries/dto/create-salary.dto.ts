import {
  IsNumber, IsOptional, IsString, IsEnum, IsBoolean,
  IsInt, Min, Max, IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSalaryDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsInt()
  @Min(2020)
  @Max(2100)
  @Type(() => Number)
  year: number;

  @IsInt()
  @Min(1)
  @Max(12)
  @Type(() => Number)
  month: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsEnum(['fixed', 'variable'])
  incomeType?: 'fixed' | 'variable';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(31)
  @Type(() => Number)
  paymentDay?: number;

  @IsOptional()
  @IsEnum(['fixed', 'business_day'])
  paymentDayType?: 'fixed' | 'business_day';

  @IsOptional()
  @IsBoolean()
  received?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  @Type(() => Number)
  months?: number;
}
