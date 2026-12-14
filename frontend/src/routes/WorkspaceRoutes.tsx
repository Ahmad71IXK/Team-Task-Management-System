import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ProjectsPage } from '../pages/ProjectsPage'
import { ProjectDetailsPage } from '../pages/ProjectDetailsPage'
import { TasksPage } from '../pages/TasksPage'
import { TaskDetailsPage } from '../pages/TaskDetailsPage'
import { DashboardPage } from '../pages/DashboardPage'

export function WorkspaceRoutes() {
  const loc = useLocation()
  return <Routes>
    <Route path="/dashboard" element={<DashboardPage/>}/>
    <Route path="/projects" element={<ProjectsPage/>}/>
    <Route path="/projects/:id" element={<ProjectDetailsPage key={loc.pathname}/>}/>
    <Route path="/tasks" element={<TasksPage/>}/>
    <Route path="/tasks/:id" element={<TaskDetailsPage key={loc.pathname}/>}/>
    <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
  </Routes>
}
