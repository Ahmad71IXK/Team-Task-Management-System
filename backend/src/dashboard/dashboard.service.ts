import { Injectable } from '@nestjs/common';
import type { Identity } from '../auth/auth.service';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class DashboardService {
  constructor(private readonly projects: ProjectsService) {}

  async summary(actor: Identity) {
    const projects = await this.projects.list(actor);
    const totals = { totalTasks: 0, completed: 0, pending: 0, inProgress: 0, overdue: 0 };
    for (const project of projects) {
      totals.totalTasks += project.totalTasks;
      totals.completed += project.completed;
      totals.pending += project.pending;
      totals.inProgress += project.inProgress;
      totals.overdue += project.overdue;
    }
    return { totalProjects: projects.length, ...totals, projects };
  }
}
