import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Observable, throwError } from 'rxjs';
import { tap, catchError, finalize } from 'rxjs/operators';

@Injectable()
export class RlsInterceptor implements NestInterceptor {
  constructor(@InjectDataSource() private dataSource: DataSource) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const req = context.switchToHttp().getRequest();
    const tenantId: string | undefined = req.user?.tenantId;

    if (!tenantId) return next.handle();

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    // Injeta no request para os services usarem o mesmo queryRunner
    req.queryRunner = qr;

    try {
      // SET LOCAL: válido apenas nesta transaction
      await qr.query(
        `SELECT set_config('app.current_tenant_id', $1, true)`,
        [tenantId],
      );

      let committed = false;

      return next.handle().pipe(
        tap(async () => {
          await qr.commitTransaction();
          committed = true;
        }),
        catchError(async (err) => {
          if (!committed) await qr.rollbackTransaction();
          return throwError(() => err);
        }),
        finalize(async () => {
          if (!qr.isReleased) await qr.release();
        }),
      );
    } catch (err) {
      await qr.rollbackTransaction();
      await qr.release();
      throw err;
    }
  }
}
