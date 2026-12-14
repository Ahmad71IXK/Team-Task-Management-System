import { createContext, useContext } from 'react'
import { type User } from '../types/domain'

export const UserContext = createContext<User | null>(null)
export function useUser() {
  const user = useContext(UserContext)
  if (!user) throw new Error('Session required')
  return { user, manager: user.role === 'MANAGER' }
}
