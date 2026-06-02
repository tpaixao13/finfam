import {
  Controller, Get, Put, Post, Delete,
  Body, HttpCode, UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { CurrentUser } from '../common/decorators/user.decorator';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications/settings')
@UseInterceptors(RlsInterceptor)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  getSettings(@CurrentUser('tenantId') tenantId: string) {
    return this.notificationsService.getSettings(tenantId);
  }

  @Put()
  upsertSettings(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: UpdateNotificationDto,
  ) {
    return this.notificationsService.upsertSettings(tenantId, dto);
  }

  @Post('test')
  @HttpCode(204)
  testSend(@CurrentUser('tenantId') tenantId: string) {
    return this.notificationsService.testSend(tenantId);
  }

  @Delete()
  @HttpCode(204)
  deleteSettings(@CurrentUser('tenantId') tenantId: string) {
    return this.notificationsService.deleteSettings(tenantId);
  }
}
