import { Link, useLocation } from 'react-router-dom'
import { type Task } from '../../types/domain'
import { Avatar } from '../common/Avatar'
import { StatusBadge } from './StatusBadge'
import { PriorityLabel } from './PriorityLabel'
import { Deadline } from './Deadline'
import { Empty } from '../common/Feedback'

export function TaskTable({ tasks }: { tasks: Task[] }) {
  const location = useLocation()
  if (!tasks.length) return <Empty>No tasks yet</Empty>
  return <div className="table-wrap"><table className="task-table">
    <thead><tr><th>Task name</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Deadline</th></tr></thead>
    <tbody>{tasks.map(task => <tr key={task.id}>
      <td><Link className="row-link" state={{ from: location.pathname + location.search }} to={'/tasks/' + task.id}>{task.title}</Link></td>
      <td className="project-cell">{task.project.name}</td>
      <td><StatusBadge status={task.status}/></td>
      <td><PriorityLabel priority={task.priority}/></td>
      <td><span className="person"><Avatar person={task.assignee}/>{task.assignee.name}</span></td>
      <td><Deadline task={task}/></td>
    </tr>)}</tbody>
  </table></div>
}
