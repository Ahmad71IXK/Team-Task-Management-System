import { QueryClient } from '@tanstack/react-query'
import { type User } from '../types/domain'

export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15_000 } },
})

export function setSession(user: User | null) {
  client.removeQueries({ queryKey: ['data'] })
  client.getMutationCache().clear()
  client.setQueryData(['session'], user)
}
