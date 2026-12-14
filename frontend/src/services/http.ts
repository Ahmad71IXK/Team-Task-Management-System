import { setSession } from './session'

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message)
  }
}

export async function request<T>(path: string, method = 'GET', data?: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api' + path, {
      method, credentials: 'same-origin', signal,
      headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  } catch {
    throw new ApiError(0, 'Connection lost. Check that the API is running and retry.')
  }
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => null)
  if (response.status === 401 && !path.startsWith('/auth/')) setSession(null)
  if (!response.ok || body === null) {
    const message = response.status === 429 ? 'Too many attempts. Try again in a minute.'
      : body?.message || 'The server is unavailable. Try again shortly.'
    throw new ApiError(response.status, message, body?.fields)
  }
  return body
}
