import {
  IsString, IsNumber, IsEnum, IsBoolean, IsOptional,
  IsInt, IsUUID, Min, Max, MinLength, MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExpenseCategory, PaymentMethod, BankName } from '../entities/expense.entity';

export class CreateExpenseDto {
  @ApiProperty()
  @IsString() @MinLength(1) @MaxLength(300)
  description: string;

  @ApiProperty({ example: 49.90 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @ApiProperty({ enum: ['food','transport','health','education','leisure','housing','clothing','subscriptions','investment','other'] })
  @IsEnum(['food','transport','health','education','leisure','housing','clothing','subscriptions','investment','other'])
  category: ExpenseCategory;

  @ApiProperty({ enum: ['pix','credit_card','debit_card','cash','meal_voucher','food_voucher','bank_transfer'] })
  @IsEnum(['pix','credit_card','debit_card','cash','meal_voucher','food_voucher','bank_transfer'])
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({ enum: ['nubank','itau','bradesco','santander','bb','caixa','inter','c6','xp','btg','other'] })
  @IsOptional()
  @IsEnum(['nubank','itau','bradesco','santander','bb','caixa','inter','c6','xp','btg','other'])
  bank?: BankName;

  @ApiProperty({ example: 2026 })
  @IsInt() @Min(2020) @Max(2100)
  year: number;

  @ApiProperty({ example: 5 })
  @IsInt() @Min(1) @Max(12)
  month: number;

  @ApiProperty({ example: 21 })
  @IsInt() @Min(1) @Max(31)
  day: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  paid?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString() @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ description: 'ID do usuário. Se omitido, usa o usuário logado.' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'ID do cartão de crédito. Ativa o cálculo automático de fatura.' })
  @IsOptional()
  @IsUUID()
  creditCardId?: string;
}
