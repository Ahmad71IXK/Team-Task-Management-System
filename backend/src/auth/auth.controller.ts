import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { config } from '../config/settings';
import { AuthenticatedRequest, cookieName, Public } from './auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

const cookie = { httpOnly: true, secure: config.secure, sameSite: 'lax', path: '/api' } as const;

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public(true)
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  async login(@Body() input: LoginDto, @Res({ passthrough: true }) response: Response) {
    const { user, token } = await this.auth.login(input);
    response.cookie(cookieName, token, { ...cookie, maxAge: config.ttl });
    return user;
  }

  @Get('me')
  me(@Req() request: AuthenticatedRequest) {
    return request.user;
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(request.cookies[cookieName]);
    response.clearCookie(cookieName, cookie);
  }
}
