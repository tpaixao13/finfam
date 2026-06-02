import {
  IsNumber, IsOptional, IsString, IsEnum,
  IsInt, Min, Max, MinLength, MaxLength, IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateInvestmentDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  description: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  @IsEnum(['fixed_income', 'crypto', 'stocks', 'real_estate'])
  investmentType: 'fixed_income' | 'crypto' | 'stocks' | 'real_estate';

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(100)
  @Type(() => Number)
  annualRate?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  cryptoCoin?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Type(() => Number)
  cryptoBuyPrice?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Type(() => Number)
  cryptoQuantity?: number;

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

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
