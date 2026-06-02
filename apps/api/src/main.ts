import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));

  const config  = app.get(ConfigService);
  const port    = config.get<number>('API_PORT', 4000);
  const isProd  = config.get('NODE_ENV') === 'production';

  // ── Security headers ──────────────────────────────────────
  app.use(
    helmet({
      // Swagger UI needs these relaxed in dev
      contentSecurityPolicy: isProd,
      crossOriginEmbedderPolicy: isProd,
    }),
  );

  // Trust the nginx reverse proxy (needed for correct IP, HTTPS detection)
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // ── Global prefix + URI versioning ───────────────────────
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // ── Cookie parsing ────────────────────────────────────────
  app.use(cookieParser());

  // ── CORS ─────────────────────────────────────────────────
  const frontendUrl = config.get<string>('FRONTEND_URL', 'http://localhost:3000');
  app.enableCors({
    origin: isProd
      ? [frontendUrl]
      : ['http://localhost:3000', 'http://localhost:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Key'],
  });

  // ── Global validation ─────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ── Global exception filter ───────────────────────────────
  app.useGlobalFilters(new HttpExceptionFilter());

  // ── Swagger (dev only) ────────────────────────────────────
  if (!isProd) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('FinFam API')
      .setDescription('API do sistema de gerenciamento financeiro familiar')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
    console.log(`📄 Swagger: http://localhost:${port}/api/docs`);
  }

  await app.listen(port, '0.0.0.0');
  console.log(`🚀 API running on port ${port} [${config.get('NODE_ENV')}]`);
}

bootstrap();
