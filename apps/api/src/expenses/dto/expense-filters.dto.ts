import { IsOptional, IsInt, IsEnum, IsBoolean, Min, Max, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ExpenseFiltersDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number) @IsInt() @Min(2020) @Max(2100)
  year?: number;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(12)
  month?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(['food','transport','health','education','leisure','housing','clothing','subscriptions','investment','other'])
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(['pix','credit_card','debit_card','cash','meal_voucher','food_voucher','bank_transfer'])
  paymentMethod?: string;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Boolean) @IsBoolean()
  paid?: boolean;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200)
  limit?: number = 50;
}
