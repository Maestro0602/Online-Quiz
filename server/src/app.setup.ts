import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as classTransformer from 'class-transformer';
import * as classValidator from 'class-validator';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

export function dtoPipe<T>(expectedType: new () => T): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    expectedType,
    validatorPackage: classValidator,
    transformerPackage: classTransformer
  });
}

export function getAllowedOrigins(): string[] {
  return process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3001', 'http://127.0.0.1:3001'];
}

export function setupSwagger(app: NestExpressApplication): void {
  try {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('qiuizez API')
      .setDescription('Real-time collaborative team quiz platform REST API (Auth, Quizzes, Sessions, Health)')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  } catch (err) {
    console.warn(
      '[Swagger] Skipped OpenAPI setup (missing emitDecoratorMetadata in tsx runtime):',
      err instanceof Error ? err.message : err
    );
  }
}

export function configureApp(app: NestExpressApplication): void {
  const allowedOrigins = getAllowedOrigins();

  app.set('trust proxy', 1);

  const helmetMiddleware = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        workerSrc: ["'self'", 'blob:'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'https:', 'data:'],
        connectSrc: ["'self'", 'ws:', 'wss:', ...allowedOrigins]
      }
    }
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/docs')) {
      return next();
    }
    return helmetMiddleware(req, res, next);
  });

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      validatorPackage: classValidator,
      transformerPackage: classTransformer
    })
  );

  setupSwagger(app);
}
