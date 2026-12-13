import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Role } from '../common/enums/role.enum';
import { TaskStatus } from '../common/enums/task-status.enum';

const transitions: Record<TaskStatus, TaskStatus[]> = {
  TODO: [TaskStatus.IN_PROGRESS],
  IN_PROGRESS: [TaskStatus.TODO, TaskStatus.DONE],
  DONE: [TaskStatus.IN_PROGRESS],
};

export function assertTransition(from: TaskStatus, to: TaskStatus, role: Role) {
  if (!transitions[from].includes(to)) {
    throw new ConflictException('This status transition is not allowed.');
  }
  if (from === TaskStatus.DONE && role !== Role.MANAGER) {
    throw new ForbiddenException('Only managers can reopen completed tasks.');
  }
}
