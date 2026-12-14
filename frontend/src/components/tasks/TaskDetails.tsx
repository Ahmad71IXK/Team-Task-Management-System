import { Link } from 'react-router-dom'
import { type Task } from '../../types/domain'
import { displayDate } from '../../utils/dates'
import { Avatar } from '../common/Avatar'
import { ProjectMark } from '../projects/ProjectMark'
import { Deadline } from './Deadline'

export function TaskDetails({ task }: { task: Task }) {
  return <section className="card padded">
    <h2>Task details</h2>
    <dl>
      <dt>Project</dt><dd><Link className="person" to={'/projects/' + task.projectId}><ProjectMark id={task.projectId}/>{task.project.name}</Link></dd>
      <dt>Assignee</dt><dd><span className="person"><Avatar person={task.assignee}/>{task.assignee.name}</span></dd>
      <dt>Deadline</dt><dd><Deadline task={task} time/></dd>
      <dt>Created</dt><dd>{displayDate(task.createdAt, true)}</dd>
      <dt>Updated</dt><dd>{displayDate(task.updatedAt, true)}</dd>
    </dl>
  </section>
}
