import {
  Injectable, CanActivate, ExecutionContext, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req   = ctx.switchToHttp().getRequest<Request>();
    const key   = req.headers['x-admin-key'] as string | undefined;
    const valid = this.config.getOrThrow<string>('ADMIN_API_KEY');

    if (!key || key !== valid) {
      throw new UnauthorizedException('Admin key inválida');
    }
    return true;
  }
}
