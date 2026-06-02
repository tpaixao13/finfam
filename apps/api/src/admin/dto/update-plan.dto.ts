import { IsEnum, IsOptional, IsDateString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { PlanType } from '../../tenants/entities/tenant.entity';

export class UpdatePlanDto {
  @IsEnum(['trial', 'starter', 'family', 'lifetime'])
  plan: PlanType;

  // Pass an ISO date string to set expiry (omit for lifetime / manual control)
  @IsOptional()
  @IsDateString()
  planExpiresAt?: string;

  // Override maxMembers if needed (defaults are applied automatically)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  maxMembers?: number;
}
