import { CalendarDays } from 'lucide-react'
import { type Task } from '../../types/domain'
import { displayDate } from '../../utils/dates'

export function Deadline({ task, time = false }: { task: Task; time?: boolean }) {
  const late = task.status !== 'DONE' && Date.parse(task.deadline) < Date.now()
  return <time dateTime={task.deadline} className={late ? 'late' : ''}>
    <CalendarDays size={14}/>{displayDate(task.deadline, time)}{late && <span className="sr-only"> Overdue</span>}
  </time>
}
