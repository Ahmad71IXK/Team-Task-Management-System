import { Link } from 'react-router-dom'
import { type DashboardData } from '../../types/domain'

export function TaskBreakdown({ data }: { data: DashboardData }) {
  const groups = [
    { name: 'To Do', status: 'TODO', value: data.pending, color: '#b8b6f9' },
    { name: 'In Progress', status: 'IN_PROGRESS', value: data.inProgress, color: '#6558df' },
    { name: 'Done', status: 'DONE', value: data.completed, color: '#28b599' },
  ]
  let offset = 0
  const active = groups.filter(g => g.value).length
  const gap = active > 1 ? 1.2 : 0
  return <section className="card breakdown">
    <h2>Task breakdown</h2>
    <div className="break-body">
      <div className="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {!active && <circle cx="60" cy="60" r="51" stroke="#edeef5"/>}
          {groups.map(g => {
            const length = g.value / (data.totalTasks || 1) * 100
            const start = offset
            offset += length
            return g.value > 0 && <circle key={g.name} cx="60" cy="60" r="51" pathLength={100}
              stroke={g.color} strokeDasharray={Math.max(length - gap, length * .7) + ' 100'} strokeDashoffset={-start}/>
          })}
        </svg>
        <Link to="/tasks"><strong>{data.totalTasks}</strong><span>Total tasks</span></Link>
      </div>
      <div className="legend">{groups.map(g =>
        <Link to={'/tasks?status=' + g.status} key={g.name}><i style={{ background: g.color }}/>{g.name}<strong>{g.value}</strong></Link>
      )}</div>
    </div>
  </section>
}
