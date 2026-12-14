import { Navigate, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { type User } from './types/domain'
import { UserContext } from './hooks/useUser'
import { ApiError, request } from './services/http'
import { Loading, Failure } from './components/common/Feedback'
import { LoginPage } from './pages/LoginPage'
import { Workspace } from './layouts/Workspace'

export function App() {
  const loc = useLocation()
  const session = useQuery({
    queryKey: ['session'],
    queryFn: async ({ signal }) => {
      try { return await request<User>('/auth/me', 'GET', undefined, signal) }
      catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
  })
  if (session.isPending) return <Loading/>
  if (session.error) return <Failure error={session.error} retry={session.refetch}/>
  if (!session.data) {
    return loc.pathname === '/login' ? <LoginPage/> : <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace/>
  }
  if (loc.pathname === '/login') {
    const from = loc.state?.from
    const destination = typeof from === 'string' && /^\/(dashboard|projects|tasks)(\/|\?|$)/.test(from)
      ? from : '/dashboard'
    return <Navigate to={destination} replace/>
  }
  return <UserContext.Provider value={session.data}><Workspace key={session.data.id}/></UserContext.Provider>
}
