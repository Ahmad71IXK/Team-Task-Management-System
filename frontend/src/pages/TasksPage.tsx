import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useUser } from '../hooks/useUser'
import { PageTitle } from '../components/common/PageTitle'
import { TaskForm } from '../components/tasks/TaskForm'
import { TaskList } from '../components/tasks/TaskList'

export function TasksPage() {
  const { manager } = useUser()
  const [open, show] = useState(false)
  const location = useLocation()
  return <>
    <PageTitle title={manager ? 'Tasks' : 'My tasks'}>
      {manager && <button className="btn primary" onClick={() => show(true)}><Plus/>New task</button>}
    </PageTitle>
    <TaskList key={new URLSearchParams(location.search).get('q')}/>
    {open && <TaskForm close={() => show(false)}/>}
  </>
}
