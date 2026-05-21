import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { AuthUser } from '../decorators/user.decorator';

// Garante que apenas o owner do tenant pode executar a ação
@Injectable()
export class OwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user as AuthUser;
    if (!user?.isOwner) {
      throw new ForbiddenException('Apenas o administrador da família pode realizar esta ação');
    }
    return true;
  }
}
