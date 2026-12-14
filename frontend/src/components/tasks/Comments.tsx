import { useState } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { type Comment } from '../../types/domain'
import { displayDate } from '../../utils/dates'
import { request } from '../../services/http'
import { useResource } from '../../hooks/useResource'
import { useWrite } from '../../hooks/useWrite'
import { Avatar } from '../common/Avatar'
import { Loading, Failure } from '../common/Feedback'

export function Comments({ path }: { path: string }) {
  const comments = useResource<Comment[]>(path)
  const [body, type] = useState('')
  const post = useWrite((text: string) => request(path, 'POST', { body: text }), () => type(''))
  return <section className="card padded">
    <h2><MessageCircle/>Comments</h2>
    {comments.error ? <Failure error={comments.error} retry={comments.refetch}/> : !comments.data ? <Loading/> :
      !comments.data.length ? <p className="muted">No comments yet. Start the conversation.</p> :
      comments.data.map(c => <div className="comment" key={c.id}>
        <Avatar person={c.author}/><div><strong>{c.author.name}</strong> <small>{displayDate(c.createdAt, true)}</small>
          <p className="prose">{c.body}</p></div>
      </div>)}
    <form className="form" onSubmit={e => { e.preventDefault(); if (body.trim() && !post.isPending) post.mutate(body.trim()) }}>
      <textarea rows={3} maxLength={2000} aria-label="Comment" required placeholder="Write a comment…" value={body}
        disabled={post.isPending} onChange={e => type(e.target.value)}/>
      {post.error && <Failure error={post.error}/>}
      <button disabled={post.isPending || !body.trim()} className="btn primary"><Send/>Post comment</button>
    </form>
  </section>
}
