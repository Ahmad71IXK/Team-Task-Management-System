import { Module } from '@nestjs/common';
import { DevtoolsModule } from '@nestjs/devtools-integration';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { config } from './config/settings';
import { DashboardModule } from './dashboard/dashboard.module';
import { options } from './database/options';
import { ProjectsModule } from './projects/projects.module';
import { TasksModule } from './tasks/tasks.module';
import { UsersModule } from './users/users.module';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
  imports: [
    TypeOrmModule.forRoot({ ...options, url: config.url, poolSize: config.poolSize, retryAttempts: 3 }),
    ...(config.devtools ? [DevtoolsModule.register({ http: true, port: 8000 })] : []),
    AuthModule,
    UsersModule,
    ProjectsModule,
    TasksModule,
    DashboardModule,
  ],
})
export class AppModule {}
