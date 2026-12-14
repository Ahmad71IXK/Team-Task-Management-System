import { ChevronRight, ChevronLeft } from 'lucide-react'

export function Pagination({ page, pages, go }: { page: number; pages: number; go: (page: number) => void }) {
  if (pages <= 1) return null
  return <div className="actions pagination">
      <button className="btn compact" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft/>Previous</button>
      Page {page} of {pages}
      <button className="btn compact" disabled={page >= pages} onClick={() => go(page + 1)}>Next<ChevronRight/></button>
    </div>
}
