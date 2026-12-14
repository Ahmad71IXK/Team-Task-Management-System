import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { type ReactNode } from 'react'

export function SeeAll({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="text-link" to={to}>{children}<ArrowRight size={15}/></Link>
}
