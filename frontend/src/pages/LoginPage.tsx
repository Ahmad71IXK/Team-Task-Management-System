import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { type User } from '../types/domain'
import { setSession } from '../services/session'
import { request } from '../services/http'
import { Brand } from '../components/common/Brand'
import { Failure } from '../components/common/Feedback'
import { LoginArt } from '../components/auth/LoginArt'

export function LoginPage() {
  const [visible, show] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const login = useMutation({
    mutationFn: (data: FormData) => request<User>('/auth/login', 'POST', Object.fromEntries(data)),
    onSuccess: user => {
      setSession(user)
      const from = location.state?.from
      navigate(typeof from === 'string' && /^\/(dashboard|projects|tasks)(\/|\?|$)/.test(from) ? from : '/dashboard', { replace: true })
    },
  })
  return <main className="login">
    <section className="sign-in">
      <Brand/>
      <form className="form" onSubmit={e => { e.preventDefault(); login.mutate(new FormData(e.currentTarget)) }}>
        <div><h1>Welcome back</h1><p>Sign in to your team workspace.</p></div>
        <label>Email address<input required name="email" type="email" autoComplete="username" placeholder="you@company.com"/></label>
        <label>Password<span className="password">
          <input required name="password" type={visible ? 'text' : 'password'} maxLength={128} autoComplete="current-password" placeholder="Enter your password"/>
          <button type="button" className="icon-btn" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => show(!visible)}>{visible ? <EyeOff/> : <Eye/>}</button>
        </span></label>
        {login.error && <Failure error={login.error}/>}
        <button className="btn primary" disabled={login.isPending}>{login.isPending ? 'Signing in…' : 'Sign in'} <ArrowRight size={18}/></button>
      </form>
      <small>Relay · Team Task Management</small>
    </section>
    <LoginArt/>
  </main>
}
