import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cookieName } from '../auth/auth.guard';

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Team Task Management API')
    .setVersion('1.0.0')
    .setDescription([
      'Use **POST /api/auth/login** first. The browser sends the HttpOnly session cookie automatically.',
      'Open Swagger at the configured APP_ORIGIN. Writes from other origins are rejected.',
      'Managers manage projects and assignments. Developers see their projects and only their assigned tasks.',
      'Use the latest task version on every edit. After a conflict, reload the task before retrying.',
    ].join('\n\n'))
    .addCookieAuth(cookieName, {
      type: 'apiKey', in: 'cookie',
      description: 'Set by login. Sign out with POST /api/auth/logout.',
    }, 'session')
    .addSecurityRequirements('session')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/docs/openapi.json',
    raw: ['json'],
    customSiteTitle: 'Team Task Management API',
    swaggerOptions: { validatorUrl: null, displayRequestDuration: true, defaultModelsExpandDepth: -1 },
  });
}
