import { type Person } from '../../types/domain'

export function Avatar({ person }: { person: Person }) {
  const initials = person.name.trim().split(/\s+/).map(s => s[0]).slice(0, 2).join('')
  return <span aria-hidden="true" className={'avatar color' + (person.name.charCodeAt(0) % 4)}>{initials}</span>
}
