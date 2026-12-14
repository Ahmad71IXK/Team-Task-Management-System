import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ExternalLink, FolderClosed, LayoutDashboard, ListChecks, LogOut, X } from 'lucide-react'
import { type Project } from '../types/domain'
import { setSession } from '../services/session'
import { useUser } from '../hooks/useUser'
import { ApiError, request } from '../services/http'
import { useResource } from '../hooks/useResource'
import { Brand } from '../components/common/Brand'
import { Avatar } from '../components/common/Avatar'
import { ProjectMark } from '../components/projects/ProjectMark'
import { Failure } from '../components/common/Feedback'

export function Sidebar({ drawer, close }: { drawer: boolean; close: () => void }) {
  const { user, manager } = useUser()
  const projects = useResource<Project[]>('/projects')
  const navigate = useNavigate()
  const logout = useMutation({
    mutationFn: () => request('/auth/logout', 'POST'),
    onSuccess: () => { setSession(null); navigate('/login', { replace: true }) },
    onError: e => { if (e instanceof ApiError && e.status === 401) setSession(null) },
  })
  return <aside className={drawer ? 'open' : ''}>
    <div className="split"><Link to="/dashboard"><Brand/></Link><button className="icon-btn mobile" aria-label="Close navigation" onClick={close}><X/></button></div>
    <nav onClick={close}>
      <h3>Workspace</h3>
      <NavLink to="/dashboard"><LayoutDashboard/>Dashboard</NavLink>
      <NavLink to="/projects" end><FolderClosed/>Projects</NavLink>
      <NavLink to="/tasks"><ListChecks/>{manager ? 'Tasks' : 'My tasks'}</NavLink>
      {projects.data && projects.data.length > 0 && <>
        <h3>{manager ? 'Projects' : 'My projects'}</h3>
        {projects.data.map(p => <NavLink key={p.id} to={'/projects/' + p.id}>
          <ProjectMark id={p.id}/><span className="truncate">{p.name}</span>
        </NavLink>)}
      </>}
    </nav>
    <div className="account">
      {import.meta.env.DEV && <a className="docs" href="/api/docs" target="_blank" rel="noreferrer">API documentation <ExternalLink size={14}/></a>}
      {logout.error && <Failure error={logout.error}/>}
      <div className="account-row"><Avatar person={user}/>
        <div className="truncate"><strong>{user.name}</strong><small>{manager ? 'Manager' : 'Developer'}</small></div>
        <button className="icon-btn" title="Sign out" aria-label="Sign out" disabled={logout.isPending} onClick={() => logout.mutate()}><LogOut size={18}/></button>
      </div>
    </div>
  </aside>
}
