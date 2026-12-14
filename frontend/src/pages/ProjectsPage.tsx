import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, ArrowUpRight } from 'lucide-react'
import { type Project } from '../types/domain'
import { useUser } from '../hooks/useUser'
import { useResource } from '../hooks/useResource'
import { ProjectMark } from '../components/projects/ProjectMark'
import { Progress } from '../components/projects/Progress'
import { Loading, Failure, Empty } from '../components/common/Feedback'
import { PageTitle } from '../components/common/PageTitle'
import { ProjectForm } from '../components/projects/ProjectForm'

export function ProjectsPage() {
  const { manager } = useUser()
  const [name, filter] = useState('')
  const [creating, create] = useState(false)
  const projects = useResource<Project[]>('/projects')
  const matches = projects.data?.filter(p => p.name.toLowerCase().includes(name.trim().toLowerCase()))
  return <>
    <PageTitle title="Projects">
      {manager && <button className="btn primary" onClick={() => create(true)}><Plus/>New project</button>}
    </PageTitle>
    <div className="field-search project-search"><Search size={16}/><input type="search" value={name}
      placeholder="Search projects…" aria-label="Search projects" onChange={e => filter(e.target.value)}/></div>
    {projects.error ? <Failure error={projects.error} retry={projects.refetch}/> : !matches ? <Loading/> :
      !matches.length ? <Empty>{name ? 'No matching projects' : manager ? 'Create your first project to get started.' : 'No assigned projects yet.'}</Empty> :
      <div className="project-grid">{matches.map(p => <Link className="card project-card" key={p.id} to={'/projects/' + p.id}>
        <h2><ProjectMark id={p.id}/>{p.name}<ArrowUpRight size={17}/></h2>
        {p.description && <p>{p.description}</p>}
        <div className="split"><span>{p.completed} of {p.totalTasks} tasks done</span>{p.overdue > 0 && <span className="late">{p.overdue} overdue</span>}</div>
        <Progress project={p}/>
      </Link>)}</div>}
    {creating && <ProjectForm close={() => create(false)}/>}
  </>
}
