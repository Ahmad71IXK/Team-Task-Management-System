import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../openapi/errors';
import { CurrentUser } from '../openapi/responses';
import type { Response } from 'express';
import { config } from '../config/settings';
import { AuthenticatedRequest, cookieName, Public } from './auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

const cookie = { httpOnly: true, secure: config.secure, sameSite: 'lax', path: '/api' } as const;

@ApiTags('Authentication')
@ApiErrors(401, 500)
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public(true)
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in and start a session', security: [], description: 'Limited to 10 attempts per minute per client IP.' })
  @ApiOkResponse({
    type: CurrentUser,
    headers: { 'Set-Cookie': { description: 'HttpOnly team_session cookie scoped to /api.', schema: { type: 'string' } } },
  })
  @ApiErrors(400, 403, 429)
  async login(@Body() input: LoginDto, @Res({ passthrough: true }) response: Response) {
    const { user, token } = await this.auth.login(input);
    response.cookie(cookieName, token, { ...cookie, maxAge: config.ttl });
    return user;
  }

  @Get('me')
  @ApiOperation({ summary: 'Read the current account and role' })
  @ApiOkResponse({ type: CurrentUser })
  me(@Req() request: AuthenticatedRequest) {
    return request.user;
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoke the current session and clear its cookie' })
  @ApiNoContentResponse({ description: 'Signed out.' })
  @ApiErrors(403)
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(request.cookies[cookieName]);
    response.clearCookie(cookieName, cookie);
  }
}
