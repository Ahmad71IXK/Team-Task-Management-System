import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Plus, ArrowLeft, Pencil } from 'lucide-react'
import { type ProjectDetail } from '../types/domain'
import { useUser } from '../hooks/useUser'
import { useResource } from '../hooks/useResource'
import { ProjectMark } from '../components/projects/ProjectMark'
import { Progress } from '../components/projects/Progress'
import { Loading, Failure } from '../components/common/Feedback'
import { PageTitle } from '../components/common/PageTitle'
import { ProjectForm } from '../components/projects/ProjectForm'
import { Members } from '../components/projects/Members'
import { TaskForm } from '../components/tasks/TaskForm'
import { TaskList } from '../components/tasks/TaskList'

export function ProjectDetailsPage() {
  const { manager } = useUser()
  const project = useResource<ProjectDetail>('/projects/' + useParams().id)
  const [modal, show] = useState<'edit' | 'task'>()
  const p = project.data
  if (project.error) return <Failure error={project.error} retry={project.refetch}/>
  if (!p) return <Loading/>
  return <>
    <Link className="back" to="/projects"><ArrowLeft size={15}/>Back to projects</Link>
    <PageTitle title={p.name}>
      {manager && <>
        <button className="btn" onClick={() => show('edit')}><Pencil/>Edit project</button>
        <button className="btn primary" onClick={() => show('task')}><Plus/>New task</button>
      </>}
    </PageTitle>
    <div className="chart-grid">
      <section className="card padded">
        <h2><ProjectMark id={p.id}/>{manager ? 'Project progress' : 'My progress'}</h2>
        {p.description && <p className="prose">{p.description}</p>}
        <p>{p.completed} of {p.totalTasks} tasks completed</p><Progress project={p}/>
      </section>
      <Members project={p}/>
    </div>
    <TaskList projectId={p.id}/>
    {modal === 'edit' && <ProjectForm project={p} close={() => show(undefined)}/>}
    {modal === 'task' && <TaskForm lockedProject={p.id} close={() => show(undefined)}/>}
  </>
}
