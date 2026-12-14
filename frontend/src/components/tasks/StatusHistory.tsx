import { ArrowRight, Clock3 } from 'lucide-react'
import { type HistoryEvent } from '../../types/domain'
import { displayDate } from '../../utils/dates'
import { useResource } from '../../hooks/useResource'
import { StatusBadge } from './StatusBadge'
import { Loading, Failure, Empty } from '../common/Feedback'

export function StatusHistory({ path }: { path: string }) {
  const history = useResource<HistoryEvent[]>(path)
  return <section className="card padded">
    <h2><Clock3/>Status history</h2>
    {history.error ? <Failure error={history.error} retry={history.refetch}/> : !history.data ? <Loading/> :
      !history.data.length ? <Empty>No status changes yet</Empty> :
      history.data.map(event => <div key={event.id} className="event">
        <strong>{event.actor.name}</strong><small>{displayDate(event.changedAt, true)}</small>
        <div className="actions"><StatusBadge status={event.fromStatus}/><ArrowRight size={14}/><StatusBadge status={event.toStatus}/></div>
      </div>)}
  </section>
}
