import { useState } from 'react'
import { Plus } from 'lucide-react'
import { type DashboardData, type TaskPage } from '../types/domain'
import { useUser } from '../hooks/useUser'
import { useResource } from '../hooks/useResource'
import { Loading, Failure } from '../components/common/Feedback'
import { SeeAll } from '../components/common/SeeAll'
import { PageTitle } from '../components/common/PageTitle'
import { TaskForm } from '../components/tasks/TaskForm'
import { TaskTable } from '../components/tasks/TaskTable'
import { TaskBreakdown } from '../components/dashboard/TaskBreakdown'
import { ProjectProgress } from '../components/dashboard/ProjectProgress'
import { Metrics } from '../components/dashboard/Metrics'

export function DashboardPage() {
  const { manager } = useUser()
  const [creating, create] = useState(false)
  const summary = useResource<DashboardData>('/dashboard')
  const tasks = useResource<TaskPage>('/tasks?sortBy=updatedAt&order=desc&pageSize=5')
  if (summary.error) return <Failure error={summary.error} retry={summary.refetch}/>
  if (!summary.data) return <Loading/>
  const d = summary.data
  return <>
    <PageTitle title="Dashboard" subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}>
      {manager && <button className="btn primary" onClick={() => create(true)}><Plus/>New task</button>}
    </PageTitle>
    <Metrics data={d}/>
    <div className="chart-grid">
      <TaskBreakdown data={d}/>
      <ProjectProgress projects={d.projects}/>
    </div>
    <section className="card">
      <div className="split section-title"><h2>Recent tasks</h2><SeeAll to="/tasks?sortBy=updatedAt">View all tasks</SeeAll></div>
      {tasks.error ? <Failure error={tasks.error} retry={tasks.refetch}/> : tasks.data ? <TaskTable tasks={tasks.data.items}/> : <Loading/>}
    </section>
    {creating && <TaskForm close={() => create(false)}/>}
  </>
}
