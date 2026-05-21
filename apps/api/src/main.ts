import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));

  const configService = app.get(ConfigService);
  const port = configService.get<number>('API_PORT', 4000);
  const isDev = configService.get('NODE_ENV') !== 'production';

  // Prefixo global + versionamento
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // Middlewares
  app.use(cookieParser());

  // CORS — permite o frontend em dev e prod
  app.enableCors({
    origin: isDev
      ? ['http://localhost:3000', 'http://localhost:5173']
      : [configService.get<string>('FRONTEND_URL', '')],
    credentials: true,   // necessário para cookies httpOnly
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Pipes globais — valida e transforma DTOs automaticamente
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,      // remove campos não declarados no DTO
      forbidNonWhitelisted: true,
      transform: true,      // converte strings para numbers/booleans
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Filtro global de exceções
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger — apenas em desenvolvimento
  if (isDev) {
    const config = new DocumentBuilder()
      .setTitle('FinFam API')
      .setDescription('API do sistema de gerenciamento financeiro familiar')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
    console.log(`📄 Swagger disponível em http://localhost:${port}/api/docs`);
  }

  await app.listen(port);
  console.log(`🚀 API rodando em http://localhost:${port}/api/v1`);
}

bootstrap();
