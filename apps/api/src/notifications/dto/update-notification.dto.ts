import {
  IsBoolean, IsString, IsNumber,
  IsOptional, Min, Max,
} from 'class-validator';

export class UpdateNotificationDto {
  @IsOptional() @IsBoolean()
  enabled?: boolean;

  @IsOptional() @IsString()
  botToken?: string;

  @IsOptional() @IsString()
  chatId?: string;

  @IsOptional() @IsNumber() @Min(0) @Max(23)
  sendHour?: number;

  @IsOptional() @IsNumber() @Min(0) @Max(59)
  sendMinute?: number;
}
