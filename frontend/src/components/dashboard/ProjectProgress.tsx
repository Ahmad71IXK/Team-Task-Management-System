import { Link } from 'react-router-dom'
import { type Project } from '../../types/domain'
import { useUser } from '../../hooks/useUser'
import { ProjectMark } from '../projects/ProjectMark'
import { Progress } from '../projects/Progress'
import { Empty } from '../common/Feedback'
import { SeeAll } from '../common/SeeAll'

export function ProjectProgress({ projects }: { projects: Project[] }) {
  const { manager } = useUser()
  return <section className="card projects-overview">
    <div className="split"><h2>{manager ? 'Project progress' : 'My progress'}</h2><SeeAll to="/projects">View all</SeeAll></div>
    {!projects.length && <Empty>No projects yet</Empty>}
    <div className="progress-list">{projects.slice(0, 4).map(p => <Link key={p.id} to={'/projects/' + p.id}>
      <ProjectMark id={p.id}/><div className="truncate"><strong>{p.name}</strong><small>{p.completed} of {p.totalTasks} tasks</small></div>
      <Progress project={p}/>
    </Link>)}</div>
  </section>
}
