import { Boxes, CircleDashed, Layers, Orbit } from 'lucide-react'

export function ProjectMark({ id }: { id: string }) {
  const index = (parseInt(id.slice(-4), 16) + 1) % 4
  const Icon = [Layers, Orbit, Boxes, CircleDashed][index]
  return <span className={'project-mark color' + index}><Icon size={18}/></span>
}
