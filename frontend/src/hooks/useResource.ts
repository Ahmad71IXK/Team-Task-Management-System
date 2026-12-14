import { useQuery } from '@tanstack/react-query'
import { request } from '../services/http'
import { useUser } from './useUser'

export function useResource<T>(path: string, enabled = true) {
  const { user } = useUser()
  return useQuery({
    queryKey: ['data', user.id, path], enabled,
    queryFn: ({ signal }) => request<T>(path, 'GET', undefined, signal),
  })
}
