import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { argon2id, hash, verify } from 'argon2';
import { MoreThan, Repository } from 'typeorm';
import { config } from '../config/settings';
import { User } from '../users/entities/user.entity';
import { Session } from './entities/session.entity';
import { LoginDto } from './dto/login.dto';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
function identity({ id, name, email, role }: User) {
  return { id, name, email, role };
}
export type Identity = ReturnType<typeof identity>;

@Injectable()
export class AuthService {
  // Unknown accounts still perform the password verification step.
  private readonly dummy = hash(randomBytes(32), { type: argon2id });

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  async login({ email, password }: LoginDto) {
    const user = await this.users.findOne({
      where: { email },
      select: { id: true, name: true, email: true, role: true, passwordHash: true },
    });
    const valid = await verify(user?.passwordHash ?? await this.dummy, password);
    if (!user || !valid) throw new UnauthorizedException('Invalid email or password.');
    const token = randomBytes(32).toString('hex');
    await this.sessions.insert({
      userId: user.id, tokenHash: digest(token), expiresAt: new Date(Date.now() + config.ttl),
    });
    return { token, user: identity(user) };
  }

  async authenticate(token: unknown) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException();
    const session = await this.sessions.findOne({
      where: { tokenHash: digest(token), expiresAt: MoreThan(new Date()) },
      relations: { user: true },
    });
    if (!session) throw new UnauthorizedException();
    return identity(session.user);
  }

  async logout(token: string) {
    await this.sessions.delete({ tokenHash: digest(token) });
  }
}
