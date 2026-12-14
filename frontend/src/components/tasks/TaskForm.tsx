import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { type Project, type ProjectDetail, priorities, type Task } from '../../types/domain'
import { localDeadline } from '../../utils/dates'
import { request } from '../../services/http'
import { useResource } from '../../hooks/useResource'
import { useWrite } from '../../hooks/useWrite'
import { Loading, Failure } from '../common/Feedback'
import { Modal } from '../common/Modal'
import { FormActions } from '../common/FormActions'

export function TaskForm({ close, lockedProject, task }: {
  close: () => void; lockedProject?: string; task?: Task
}) {
  const navigate = useNavigate()
  const projects = useResource<Project[]>('/projects')
  const [projectId, select] = useState(task?.projectId ?? lockedProject ?? '')
  const [assignee, assign] = useState(task?.assigneeId || '')
  const project = useResource<ProjectDetail>('/projects/' + projectId, !!projectId)
  const members = project.data?.members
  const eligible = members?.some(person => person.id === assignee)
  const save = useWrite<Task, Record<string, unknown>>(
    input => task ? request('/tasks/' + task.id, 'PATCH', input) : request('/tasks', 'POST', input),
    saved => { close(); if (!task) navigate('/tasks/' + saved.id) },
  )
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!eligible || save.isPending) return
    const input = Object.fromEntries(new FormData(e.currentTarget))
    const unchanged = task && input.deadline === localDeadline(new Date(task.deadline))
    save.mutate({
      ...input, assigneeId: assignee,
      deadline: unchanged ? task.deadline : new Date(String(input.deadline)).toISOString(),
      ...(task ? { version: task.version } : { projectId }),
    })
  }
  return <Modal title={task ? 'Edit task' : 'New task'} close={close} busy={save.isPending}>
    <form className="form" onSubmit={submit}>
      <label>Task name<input name="title" required pattern=".*\S.*" maxLength={160} placeholder="What needs to be done?" defaultValue={task?.title}/></label>
      <label>Description<textarea name="description" required maxLength={5000} rows={3} placeholder="Add details for your team" defaultValue={task?.description}/></label>
      <div className="pair">
        <label>Project<select required value={projectId} disabled={!!(lockedProject || task)}
          onChange={e => { select(e.target.value); assign('') }}>
          <option value="">Select project</option>
          {projects.data?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></label>
        <label>Assignee<select required value={assignee} disabled={!members?.length} onChange={e => assign(e.target.value)}>
          <option value="">Select developer</option>
          {members?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></label>
      </div>
      {(project.isLoading || projects.isLoading) && <Loading/>}
      {projects.error && <Failure error={projects.error} retry={projects.refetch}/>}
      {project.error && <Failure error={project.error} retry={project.refetch}/>}
      {projects.data?.length === 0 && <Link onClick={close} to="/projects" className="text-link">Create a project first →</Link>}
      {members?.length === 0 && <Link onClick={close} to={'/projects/' + projectId} className="text-link">Add a developer to this project first →</Link>}
      <div className="pair">
        <label>Priority<select name="priority" defaultValue={task?.priority || 'MEDIUM'}>
          {Object.entries(priorities).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Deadline<input required name="deadline" type="datetime-local" defaultValue={task ? localDeadline(new Date(task.deadline)) : ''}/></label>
      </div>
      <small>Local time · {Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
      {save.error && <Failure error={save.error}/>}
      <FormActions busy={save.isPending} disabled={!eligible} close={close} label={task ? 'Save changes' : 'Create task'}/>
    </form>
  </Modal>
}
