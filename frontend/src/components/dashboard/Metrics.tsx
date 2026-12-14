import { Link } from 'react-router-dom'
import { ListChecks, CalendarClock, CheckCheck, FolderKanban } from 'lucide-react'
import { type DashboardData } from '../../types/domain'

export function Metrics({ data }: { data: DashboardData }) {
  const metrics = [
    { label: 'Total projects', value: data.totalProjects, icon: FolderKanban, to: '/projects', color: 'violet' },
    { label: 'Total tasks', value: data.totalTasks, icon: ListChecks, to: '/tasks', color: 'blue' },
    { label: 'Completed', value: data.completed, icon: CheckCheck, to: '/tasks?status=DONE', color: 'green' },
    { label: 'Overdue', value: data.overdue, icon: CalendarClock, to: '/tasks?overdue=true', color: 'red' },
  ]
  return <div className="metrics">{metrics.map(m => <Link className="card metric" to={m.to} key={m.label}>
      <div className={'metric-symbol ' + m.color}><m.icon size={22}/></div>
      <div><span>{m.label}</span><strong>{m.value}</strong></div>
    </Link>)}</div>
}
