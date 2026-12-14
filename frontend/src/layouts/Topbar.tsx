import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Menu, Search } from 'lucide-react'
import { useUser } from '../hooks/useUser'
import { Avatar } from '../components/common/Avatar'

export function Topbar({ title, open }: { title: string; open: () => void }) {
  const { user } = useUser()
  const navigate = useNavigate()
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return <header className="topbar">
    <button className="icon-btn mobile" aria-label="Open navigation" onClick={open}><Menu/></button>
    <div className="crumbs">Workspace<ChevronRight size={14}/><strong>{title}</strong></div>
    <form className="top-search" onSubmit={e => {
      e.preventDefault()
      const value = search.current!.value.trim()
      navigate(value ? '/tasks?q=' + encodeURIComponent(value) : '/tasks')
      search.current!.value = ''
      search.current!.blur()
    }}>
      <Search size={17}/><input ref={search} aria-label="Search all tasks" placeholder="Search tasks…" maxLength={100}/>
      <kbd>Ctrl K</kbd>
    </form>
    <div className="profile"><Avatar person={user}/></div>
  </header>
}
