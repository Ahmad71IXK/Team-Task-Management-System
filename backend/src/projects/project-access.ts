import type { Repository } from 'typeorm';
import type { Identity } from '../auth/auth.service';
import { Role } from '../common/enums/role.enum';
import { Project } from './entities/project.entity';
import { ProjectMember } from './entities/project-member.entity';

export function visibleProjects(projects: Repository<Project>, actor: Identity) {
  const query = projects.createQueryBuilder('project');
  if (actor.role !== Role.MANAGER) {
    query.innerJoin(ProjectMember, 'member',
      'member.projectId = project.id AND member.developerId = :viewerId',
      { viewerId: actor.id });
  }
  return query;
}
