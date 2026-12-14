import { type ReactNode } from 'react'
import { Inbox, LoaderCircle } from 'lucide-react'
import { ApiError } from '../../services/http'

export function Loading() {
  return <div className="feedback" role="status"><LoaderCircle className="spin" size={22}/>Loading…</div>
}

export function Failure({ error, retry }: { error: Error; retry?: () => void }) {
  return <div className="notice" role="alert">{error instanceof ApiError && error.status === 404
    ? 'This item is unavailable or outside your workspace.' : error.message}
    {retry && <button type="button" className="text-link" onClick={retry}>Retry</button>}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="feedback"><Inbox size={22}/>{children}</div>
}
