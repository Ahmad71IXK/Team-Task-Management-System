import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Role } from '../common/enums/role.enum';
import { config } from '../config/settings';
import { AuthService, Identity } from './auth.service';

export const Public = Reflector.createDecorator<boolean>();
export const RequireRole = Reflector.createDecorator<Role>();
export const cookieName = 'team_session';
export type AuthenticatedRequest = Request & { user: Identity };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService, private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin !== config.origin) {
      throw new ForbiddenException('Invalid request origin.');
    }
    const handler = context.getHandler();
    if (this.reflector.get(Public, handler)) return true;
    req.user = await this.auth.authenticate(req.cookies[cookieName]);
    const role = this.reflector.getAllAndOverride(RequireRole, [handler, context.getClass()]);
    if (role && req.user.role !== role) throw new ForbiddenException();
    return true;
  }
}
