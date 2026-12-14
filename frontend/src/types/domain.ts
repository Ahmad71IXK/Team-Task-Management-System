export type NamedEntity = { id: string; name: string }
export type Person = NamedEntity
export type User = Person & { email: string; role: 'MANAGER' | 'DEVELOPER' }
export type Stats = {
  totalTasks: number; completed: number; pending: number; inProgress: number; overdue: number
}
export type Project = NamedEntity & Stats & { description: string; completionPercentage: number }
export type ProjectDetail = Project & { members: Person[] }
export type DashboardData = Stats & { totalProjects: number; projects: Project[] }

export const statuses = { TODO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done' }
export const priorities = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' }
export type Status = keyof typeof statuses
export type Priority = keyof typeof priorities
export type Task = {
  id: string; title: string; description: string; project: NamedEntity; assignee: Person
  projectId: string; assigneeId: string; version: number; priority: Priority
  status: Status; deadline: string; createdAt: string; updatedAt: string
}
export type TaskPage = { items: Task[]; page: number; pageSize: number; total: number }
export type Comment = { id: string; body: string; author: Person; createdAt: string }
export type HistoryEvent = { id: string; fromStatus: Status; toStatus: Status; actor: Person; changedAt: string }
