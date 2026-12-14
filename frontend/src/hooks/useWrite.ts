import { useMutation } from '@tanstack/react-query'
import { client } from '../services/session'
import { ApiError } from '../services/http'

export function useWrite<T, V>(write: (value: V) => Promise<T>, onSaved?: (result: T) => void) {
  return useMutation({
    mutationFn: write,
    onSuccess: async result => {
      await client.invalidateQueries({ queryKey: ['data'] })
      onSaved?.(result)
    },
    onError: error => {
      if (error instanceof ApiError && [404, 409, 422].includes(error.status)) {
        void client.invalidateQueries({ queryKey: ['data'] })
      }
    },
  })
}
