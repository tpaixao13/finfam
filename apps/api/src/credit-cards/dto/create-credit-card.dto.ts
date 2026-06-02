import {
  IsString, IsInt, IsOptional, IsBoolean,
  MinLength, MaxLength, Min, Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCreditCardDto {
  @IsString() @MinLength(1) @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString() @MaxLength(30)
  bank?: string;

  @IsInt() @Min(1) @Max(28)
  @Type(() => Number)
  closingDay: number;

  @IsInt() @Min(1) @Max(28)
  @Type(() => Number)
  dueDay: number;

  @IsOptional()
  @IsString() @MaxLength(4)
  lastFourDigits?: string;

  @IsOptional()
  @IsString() @MaxLength(20)
  color?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
