import { Circle, CircleCheck, CircleDot } from 'lucide-react'
import { statuses, type Status } from '../../types/domain'

export function StatusBadge({ status }: { status: Status }) {
  const Icon = { TODO: Circle, IN_PROGRESS: CircleDot, DONE: CircleCheck }[status]
  return <span className={'badge ' + status}><Icon size={13}/>{statuses[status]}</span>
}
