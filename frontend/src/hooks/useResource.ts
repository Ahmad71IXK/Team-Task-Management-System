import { useQuery } from '@tanstack/react-query'
import { request } from '../services/http'

export function useResource<T>(path: string, enabled = true) {
  return useQuery({
    queryKey: ['data', path], enabled,
    queryFn: ({ signal }) => request<T>(path, 'GET', undefined, signal),
  })
}
