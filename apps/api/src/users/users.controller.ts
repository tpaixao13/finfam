import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, HttpCode, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import {
  IsString, IsEmail, MinLength, MaxLength, IsOptional, Matches,
} from 'class-validator';
import { UsersService } from './users.service';
import { CurrentUser } from '../common/decorators/user.decorator';
import { OwnerGuard } from '../common/guards/owner.guard';

class AddMemberDto {
  @IsString() @MinLength(2) @MaxLength(100) name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  password: string;
}

class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @IsOptional() @IsString() avatarUrl?: string;
}

class ChangePasswordDto {
  @IsString() currentPassword: string;
  @IsString() @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  newPassword: string;
}

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private service: UsersService) {}

  @Get()
  findMembers(@CurrentUser('tenantId') tenantId: string) {
    return this.service.findTenantMembers(tenantId);
  }

  @Get('me')
  getMe(@CurrentUser('userId') userId: string) {
    return this.service.findMe(userId);
  }

  @Post()
  @HttpCode(201)
  @UseGuards(OwnerGuard)
  addMember(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: AddMemberDto,
  ) {
    return this.service.addMember(tenantId, dto);
  }

  @Patch('me')
  updateProfile(
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.service.updateProfile(userId, dto);
  }

  @Patch('me/password')
  @HttpCode(204)
  changePassword(
    @CurrentUser('userId') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.service.changePassword(userId, dto.currentPassword, dto.newPassword);
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(OwnerGuard)
  deactivate(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.service.deactivate(id, tenantId);
  }
}
