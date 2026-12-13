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
    // Parser messages can contain the original request, including login credentials.
    if (status === 400 && error.cause instanceof SyntaxError) {
      return response.status(400).json({ code: 'BAD_REQUEST', message: 'Invalid JSON body.' });
    }
    const body = error.getResponse();
    const message = typeof body === 'object' && 'message' in body ? body.message : error.message;
    const details = typeof body === 'object' && 'fields' in body ? body.fields : undefined;
    const code = typeof body === 'object' && 'code' in body ? body.code : HttpStatus[status];
    response.status(status).json({
      code, message: Array.isArray(message) ? message.join(' ') : message, fields: details,
    });
  }
}
