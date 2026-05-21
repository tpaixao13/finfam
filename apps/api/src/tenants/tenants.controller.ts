import { Controller, Get, Patch, Body } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { IsString, MinLength, MaxLength } from 'class-validator';
import { TenantsService } from './tenants.service';
import { CurrentUser } from '../common/decorators/user.decorator';

class UpdateTenantDto {
  @IsString() @MinLength(2) @MaxLength(100)
  name: string;
}

@ApiTags('tenants')
@ApiBearerAuth()
@Controller('tenants')
export class TenantsController {
  constructor(private service: TenantsService) {}

  @Get('me')
  getMe(@CurrentUser('tenantId') tenantId: string) {
    return this.service.findById(tenantId);
  }

  @Patch('me')
  updateMe(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.service.updateName(tenantId, dto.name);
  }
}
