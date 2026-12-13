import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { config } from './config/settings';
import { options } from './database/options';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({ ...options, url: config.url, retryAttempts: 3 }),
    AuthModule,
    UsersModule,
  ],
})
export class AppModule {}
