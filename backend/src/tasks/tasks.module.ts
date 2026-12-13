import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { TaskActivityService } from './task-activity.service';

@Module({
  imports: [ProjectsModule],
  controllers: [TasksController],
  providers: [TasksService, TaskActivityService],
})
export class TasksModule {}
