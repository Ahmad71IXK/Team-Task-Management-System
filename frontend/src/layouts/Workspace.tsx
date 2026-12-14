import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { WorkspaceRoutes } from '../routes/WorkspaceRoutes'

export function Workspace() {
  const [drawer, open] = useState(false)
  const loc = useLocation()
  const section = loc.pathname.split('/')[1]
  const title = section === 'projects' ? 'Projects' : section === 'tasks' ? 'Tasks' : 'Dashboard'
  useEffect(() => {
    open(false)
    document.title = title + ' · Relay'
    window.scrollTo(0, 0)
  }, [loc.pathname, title])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') open(false) }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  return <div className="workspace">
    {drawer && <button aria-label="Dismiss navigation" className="shade" onClick={() => open(false)}/>}
    <Sidebar drawer={drawer} close={() => open(false)}/>
    <div className="canvas">
      <Topbar title={title} open={() => open(true)}/>
      <main className="content">
        <WorkspaceRoutes/>
      </main>
    </div>
  </div>
}
