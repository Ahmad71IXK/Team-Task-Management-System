import {
  BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, QueryFailedError, Repository } from 'typeorm';
import type { Identity } from '../auth/auth.service';
import { Role } from '../common/enums/role.enum';
import { Task } from '../tasks/entities/task.entity';
import { overdueCondition, taskScope } from '../tasks/task-access';
import { User } from '../users/entities/user.entity';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { ProjectMember } from './entities/project-member.entity';
import { Project } from './entities/project.entity';
import { visibleProjects } from './project-access';

type ProjectCounts = Project & {
  totalTasks: number;
  completed: number;
  pending: number;
  inProgress: number;
  overdue: number;
};

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private readonly projects: Repository<Project>,
    @InjectRepository(ProjectMember) private readonly members: Repository<ProjectMember>,
  ) {}

  list(actor: Identity) {
    return this.summaries(this.projects, actor);
  }

  private async summaries(projects: Repository<Project>, actor: Identity, projectId?: string) {
    const query = visibleProjects(projects, actor)
      .leftJoin(Task, 'task', 'task.projectId = project.id AND ' + taskScope(actor), { viewerId: actor.id })
      .select('project.id', 'id')
      .addSelect('project.name', 'name')
      .addSelect('project.description', 'description')
      .addSelect('project.createdAt', 'createdAt')
      .addSelect('project.updatedAt', 'updatedAt')
      .addSelect('COUNT(task.id)::int', 'totalTasks')
      .addSelect("COUNT(*) FILTER (WHERE task.status = 'DONE')::int", 'completed')
      .addSelect("COUNT(*) FILTER (WHERE task.status = 'TODO')::int", 'pending')
      .addSelect("COUNT(*) FILTER (WHERE task.status = 'IN_PROGRESS')::int", 'inProgress')
      .addSelect(`COUNT(*) FILTER (WHERE ${overdueCondition})::int`, 'overdue')
      .groupBy('project.id')
      .orderBy('project.name', 'ASC')
      .addOrderBy('project.id', 'ASC');

    if (projectId) query.andWhere('project.id = :projectId', { projectId });
    const rows = await query.getRawMany<ProjectCounts>();
    return rows.map(row => ({
      ...row,
      completionPercentage: row.totalTasks ? Math.round(100 * row.completed / row.totalTasks) : 0,
    }));
  }

  detail(actor: Identity, id: string) {
    // Check membership and read the roster from the same database snapshot.
    return this.projects.manager.transaction('REPEATABLE READ', async tx => {
      const [project] = await this.summaries(tx.getRepository(Project), actor, id);
      if (!project) throw new NotFoundException('Project not found.');
      const members = await tx.createQueryBuilder(ProjectMember, 'member')
        .innerJoin('member.developer', 'developer')
        .select('developer.id', 'id')
        .addSelect('developer.name', 'name')
        .where('member.projectId = :id', { id })
        .orderBy('developer.name', 'ASC')
        .addOrderBy('developer.id', 'ASC')
        .getRawMany<{ id: string; name: string }>();
      return { ...project, members };
    });
  }

  async create(actor: Identity, input: CreateProjectDto) {
    const project = await this.projects.save(this.projects.create(input));
    return this.detail(actor, project.id);
  }

  async update(actor: Identity, id: string, input: UpdateProjectDto) {
    if (input.description === undefined && input.name === undefined) {
      throw new BadRequestException('Provide a project name or description.');
    }
    const result = await this.projects.update(id, input);
    if (!result.affected) throw new NotFoundException('Project not found.');
    return this.detail(actor, id);
  }

  async requireProject(id: string, manager = this.projects.manager) {
    if (!await manager.existsBy(Project, { id })) throw new NotFoundException('Project not found.');
  }

  async addMember(projectId: string, developerId: string) {
    await this.requireProject(projectId);
    if (!await this.members.manager.existsBy(User, { id: developerId, role: Role.DEVELOPER })) {
      throw new UnprocessableEntityException('Select a developer account.');
    }
    await this.members.createQueryBuilder().insert()
      .values({ projectId, developerId }).orIgnore().execute();
  }

  async removeMember(projectId: string, developerId: string) {
    try {
      const result = await this.members.delete({ projectId, developerId });
      if (!result.affected) throw new NotFoundException('Project member not found.');
    } catch (error) {
      if (error instanceof QueryFailedError &&
          'constraint' in error.driverError &&
          error.driverError.constraint === 'tasks_assignee_membership_fk') {
        throw new ConflictException('Reassign all tasks before removing this member.');
      }
      throw error;
    }
  }

  async requireAssignee(tx: EntityManager, projectId: string, assigneeId: string) {
    // Keep the membership stable until the task write commits.
    const member = await tx.createQueryBuilder(ProjectMember, 'member')
      .innerJoin('member.developer', 'developer')
      .where('member.projectId = :projectId AND member.developerId = :assigneeId', { projectId, assigneeId })
      .andWhere('developer.role = :role', { role: Role.DEVELOPER })
      .setLock('pessimistic_read')
      .getOne();
    if (!member) {
      throw new UnprocessableEntityException({
        code: 'INVALID_ASSIGNEE',
        message: 'Choose a developer who belongs to this project.',
        fields: { assigneeId: 'This developer is not a project member.' },
      });
    }
  }
}
