import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ApiError } from './responses';

const errors = {
  400: 'Invalid request fields, identifier or filter.',
  401: 'Missing, expired or invalid session or credentials.',
  403: 'Insufficient permissions or invalid request origin.',
  404: 'Resource missing or outside your access scope.',
  409: 'Stale version, invalid transition or member still assigned to tasks.',
  422: 'The selected account is ineligible or outside the project.',
  429: 'Too many login attempts. Try again later.',
  500: 'Unexpected server error. Use the request ID when reporting the issue.',
  503: 'Database or schema unavailable.',
};

export function ApiErrors(...statuses: (keyof typeof errors)[]) {
  return applyDecorators(...statuses.map(status =>
    ApiResponse({ status, type: ApiError, description: errors[status] }),
  ));
}
