import { priorities, type Priority } from '../../types/domain'

export function PriorityLabel({ priority }: { priority: Priority }) {
  return <span className={'priority ' + priority}><i><b/><b/><b/></i>{priorities[priority]}</span>
}
