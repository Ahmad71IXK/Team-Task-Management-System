import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil } from 'lucide-react'
import { statuses, type Status, type Task } from '../types/domain'
import { useUser } from '../hooks/useUser'
import { request } from '../services/http'
import { useResource } from '../hooks/useResource'
import { useWrite } from '../hooks/useWrite'
import { StatusBadge } from '../components/tasks/StatusBadge'
import { PriorityLabel } from '../components/tasks/PriorityLabel'
import { Loading, Failure } from '../components/common/Feedback'
import { PageTitle } from '../components/common/PageTitle'
import { Comments } from '../components/tasks/Comments'
import { StatusHistory } from '../components/tasks/StatusHistory'
import { TaskDetails } from '../components/tasks/TaskDetails'
import { TaskForm } from '../components/tasks/TaskForm'

export function TaskDetailsPage() {
  const { manager } = useUser()
  const location = useLocation()
  const path = '/tasks/' + useParams().id
  const detail = useResource<Task>(path)
  const [edit, show] = useState<Task>()
  const task = detail.data
  const update = useWrite((status: Status) => request(path + '/status', 'PATCH', { status, version: task?.version }))
  const from = location.state?.from
  const back = <Link className="back" to={from || '/tasks'}><ArrowLeft size={15}/>{from?.startsWith('/projects/') ? 'Back to project' : from === '/dashboard' ? 'Back to dashboard' : 'Back to tasks'}</Link>
  if (detail.error) return <>{back}<Failure error={detail.error} retry={detail.refetch}/></>
  if (!task) return <Loading/>
  const actions: [Status, string][] = task.status === 'TODO' ? [['IN_PROGRESS', 'Start task']]
    : task.status === 'IN_PROGRESS' ? [['TODO', 'Move to To Do'], ['DONE', 'Mark as done']]
    : manager ? [['IN_PROGRESS', 'Reopen task']] : []
  return <>{back}
    <PageTitle title={task.title}>
      {manager && <button className="btn" onClick={() => show(task)}><Pencil/>Edit task</button>}
      {actions.map(([status, label], i) => <button key={status} disabled={update.isPending} title={statuses[status]}
        className={'btn ' + (i === actions.length - 1 ? 'primary' : '')} onClick={() => update.mutate(status)}>{label}</button>)}
    </PageTitle>
    {update.error && <Failure error={update.error}/>}
    <div className="detail-grid">
      <div className="stack">
        <section className="card padded">
          <div className="actions"><StatusBadge status={task.status}/><PriorityLabel priority={task.priority}/></div>
          <h2>Description</h2><p className="prose">{task.description}</p>
        </section>
        <Comments path={path + '/comments'}/>
      </div>
      <div className="stack">
        <TaskDetails task={task}/>
        <StatusHistory path={path + '/history'}/>
      </div>
    </div>
    {edit && <TaskForm task={edit} close={() => show(undefined)}/>}
  </>
}
