import { useState, type FormEvent } from 'react'
import { Search, ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { type NamedEntity, type Person, type Project, statuses, priorities, type TaskPage } from '../../types/domain'
import { useUser } from '../../hooks/useUser'
import { useResource } from '../../hooks/useResource'
import { Loading, Failure, Empty } from '../common/Feedback'
import { TaskTable } from './TaskTable'
import { Filter } from '../common/Filter'
import { Pagination } from '../common/Pagination'

export function TaskList({ projectId }: { projectId?: string }) {
  const { manager } = useUser()
  const [params, set] = useSearchParams()
  const developers = useResource<Person[]>('/developers', manager)
  const projects = useResource<Project[]>('/projects', !projectId)
  const query = new URLSearchParams(params)
  query.set('pageSize', '10')
  if (projectId) query.set('projectId', projectId)
  if (!manager) query.delete('assigneeId')
  const list = useResource<TaskPage>('/tasks?' + query)
  const { data } = list
  const [search, setSearch] = useState(params.get('q') || '')
  function update(name: string, value: string) {
    const next = new URLSearchParams(params)
    if (name !== 'page') next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    set(next)
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    update('q', search.trim())
  }
  const options = (items: NamedEntity[] = []) => Object.fromEntries(items.map(item => [item.id, item.name]))
  const clear = () => { setSearch(''); set({}) }
  const pages = Math.ceil((data?.total ?? 0) / 10)
  const ascending = params.get('order') === 'asc'
  return <section className="card listing">
    {projectId && <h2 className="section-title">Project tasks</h2>}
    <div className="filters">
      <form onSubmit={onSubmit} className="field-search">
        <button type="submit" className="icon-btn" aria-label="Apply search"><Search size={16}/></button>
        <input type="search" value={search} placeholder="Find a task" aria-label="Find a task" maxLength={100} onChange={e => {
          setSearch(e.target.value)
          if (!e.target.value) update('q', '')
        }}/>
      </form>
      <Filter name="Status" value={params.get('status') || ''} set={v => update('status', v)} options={{ '': 'All statuses', ...statuses }}/>
      <Filter name="Priority" value={params.get('priority') || ''} set={v => update('priority', v)} options={{ '': 'All priorities', ...priorities }}/>
      {!projectId && <Filter name="Project" value={params.get('projectId') || ''} set={v => update('projectId', v)} options={{ '': 'All projects', ...options(projects.data) }}/>}
      {manager && <Filter name="Assignee" value={params.get('assigneeId') || ''} set={v => update('assigneeId', v)} options={{ '': 'All assignees', ...options(developers.data) }}/>}
      <button className={'btn compact' + (params.get('overdue') === 'true' ? ' pressed' : '')}
        aria-pressed={params.get('overdue') === 'true'} onClick={() => update('overdue', params.has('overdue') ? '' : 'true')}>Overdue</button>
      {params.size > 0 && <button className="text-link" onClick={clear}>Reset</button>}
    </div>
    <div className="list-info split">
      <strong>{data ? data.total + (data.total === 1 ? ' task' : ' tasks') : 'Tasks'}</strong>
      <div className="actions">Sort by
        <Filter name="Sort by" value={params.get('sortBy') || 'createdAt'} set={v => update('sortBy', v)}
          options={{ createdAt: 'Created', updatedAt: 'Last updated', deadline: 'Deadline', priority: 'Priority', title: 'Task name' }}/>
        <button className="icon-btn" title={ascending ? 'Ascending' : 'Descending'} aria-label="Reverse sort" onClick={() => update('order', ascending ? 'desc' : 'asc')}>
          {ascending ? <ArrowUpNarrowWide size={17}/> : <ArrowDownWideNarrow size={17}/>}
        </button>
      </div>
    </div>
    {list.error ? <Failure error={list.error} retry={list.refetch}/> : !data ? <Loading/> :
      !data.items.length && params.size ? <Empty>No matching tasks. <button className="text-link" onClick={clear}>Clear filters</button></Empty> :
        <TaskTable tasks={data.items}/>}
    {data && <Pagination page={data.page} pages={pages} go={page => update('page', String(page))}/>}
  </section>
}
