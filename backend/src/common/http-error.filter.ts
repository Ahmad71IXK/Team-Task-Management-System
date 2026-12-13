import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Response } from 'express';

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (!(error instanceof HttpException)) {
      const requestId = randomUUID();
      console.error('Request failed', requestId, error instanceof Error ? error.name : 'Unknown');
      return response.status(500).json({ code: 'INTERNAL_ERROR', message: 'Request failed.', requestId });
    }
    const status = error.getStatus();
    const body = error.getResponse();
    const message = typeof body === 'object' && 'message' in body ? body.message : error.message;
    response.status(status).json({
      code: HttpStatus[status], message: Array.isArray(message) ? message.join(' ') : message,
    });
  }
}
