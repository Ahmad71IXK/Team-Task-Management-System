import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser = require('cookie-parser');
import type { Request, Response, NextFunction } from 'express';
import { AppModule } from './app.module';
import { config } from './config/settings';
import { HttpErrorFilter } from './common/http-error.filter';
import { setupSwagger } from './openapi/setup';

export async function createApp() {
  const app = await NestFactory.create(AppModule, { snapshot: config.devtools, abortOnError: false, logger: ['warn', 'error'] });
  // Only the private Compose listener sits behind a single proxy that replaces X-Forwarded-For.
  if (config.trustProxy) app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpErrorFilter());
  if (config.docsEnabled) setupSwagger(app);
  return app;
}

if (require.main === module) {
  createApp().then(async app => {
    app.enableShutdownHooks();
    await app.listen(config.port);
    console.log('API listening on port', config.port);
  }).catch((error) => {
    console.error('API startup failed', error.code ?? error.name);
    process.exit(1);
  });
}
