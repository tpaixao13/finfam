import { Module, Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import Redis from 'ioredis';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('health')
@Controller('health')
class HealthController {
  private readonly redis: Redis;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    config: ConfigService,
  ) {
    // Dedicated lightweight connection for health checks only
    this.redis = new Redis(config.get('REDIS_URL', 'redis://localhost:6379'), {
      lazyConnect: true,
      enableReadyCheck: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 3000,
    });
  }

  @Get()
  @Public()
  async check() {
    const [db, cache] = await Promise.allSettled([
      this.dataSource.query('SELECT 1'),
      this.redis.ping(),
    ]);

    const dbOk    = db.status    === 'fulfilled';
    const cacheOk = cache.status === 'fulfilled';
    const healthy = dbOk && cacheOk;

    const result = {
      status:    healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        database: dbOk    ? 'ok' : 'error',
        cache:    cacheOk ? 'ok' : 'error',
      },
    };

    if (!healthy) {
      throw new ServiceUnavailableException(result);
    }

    return result;
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
