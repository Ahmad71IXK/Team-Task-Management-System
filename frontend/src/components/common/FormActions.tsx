import { Check } from 'lucide-react'

export function FormActions({ busy, close, label, disabled }: { disabled?: boolean; busy: boolean; close: () => void; label: string }) {
  return <div className="actions end">
    <button className="btn" type="button" disabled={busy} onClick={close}>Cancel</button>
    <button className="btn primary" disabled={busy || disabled}>{busy ? 'Saving…' : <><Check size={16}/>{label}</>}</button>
  </div>
}
