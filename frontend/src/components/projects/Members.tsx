import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, UserMinus, Users } from 'lucide-react'
import { type Person, type ProjectDetail } from '../../types/domain'
import { useUser } from '../../hooks/useUser'
import { ApiError, request } from '../../services/http'
import { useResource } from '../../hooks/useResource'
import { useWrite } from '../../hooks/useWrite'
import { Avatar } from '../common/Avatar'
import { Failure } from '../common/Feedback'

export function Members({ project }: { project: ProjectDetail }) {
  const { manager } = useUser()
  const developers = useResource<Person[]>('/developers', manager)
  const [id, select] = useState('')
  const available = developers.data?.filter(d => !project.members.some(m => m.id === d.id))
  const change = useWrite(({ method, user }: { method: 'PUT' | 'DELETE'; user: string }) =>
    request('/projects/' + project.id + '/members/' + user, method), () => select(''))
  return <section className="card padded members">
    <h2><Users/>Members ({project.members.length})</h2>
    <div className="actions">
      {project.members.length === 0 && <small>No members yet</small>}
      {project.members.map(person => <div key={person.id} className="member person">
        <Avatar person={person}/>{person.name}
        {manager && <button aria-label={'Remove ' + person.name} title={'Remove ' + person.name} className="icon-btn"
          disabled={change.isPending} onClick={() => change.mutate({ method: 'DELETE', user: person.id })}><UserMinus size={15}/></button>}
      </div>)}
    </div>
    {manager && developers.error && <Failure error={developers.error} retry={developers.refetch}/>}
    {manager && !!available?.length && <div className="actions">
      <select value={id} aria-label="Developer" onChange={e => select(e.target.value)}>
        <option value="">Select developer</option>
        {available.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <button className="btn compact" disabled={!id || change.isPending} onClick={() => change.mutate({ method: 'PUT', user: id })}><Plus/>Add member</button>
    </div>}
    {change.error && <Failure error={change.error}/>}
    {change.error instanceof ApiError && change.error.status === 409 &&
      <Link to={'/tasks?projectId=' + project.id + '&assigneeId=' + change.variables?.user} className="text-link">View assigned tasks →</Link>}
  </section>
}
