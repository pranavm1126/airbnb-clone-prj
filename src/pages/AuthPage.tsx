import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import type { User } from '../types'

export default function AuthPage() {
  const { user, signIn, signUp } = useAuth()
  const [params] = useSearchParams()
  const [isRegister, setIsRegister] = useState(params.get('mode') === 'register')
  const [role, setRole] = useState<User['role']>('guest')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  if (user) return <Navigate to="/dashboard" replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isRegister) await signUp(name, email, password, role)
      else await signIn(email, password)
      navigate('/dashboard')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">WELCOME TO STAYFINDER</p>
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{isRegister ? 'Join a community of curious travelers and thoughtful hosts.' : 'Sign in to pick up where your next trip begins.'}</p>
        <form className="stack-form" onSubmit={submit}>
          {isRegister && (
            <>
              <label>Your name<input autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label>
              <label>I am joining as
                <select value={role} onChange={(event) => setRole(event.target.value as User['role'])}>
                  <option value="guest">A guest</option><option value="host">A host</option>
                </select>
              </label>
            </>
          )}
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : 1} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button full-button" disabled={loading}>{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button>
        </form>
        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to Stayfinder?'}{' '}
          <button type="button" className="text-button" onClick={() => { setIsRegister(!isRegister); setError('') }}>
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <Link to="/" className="back-link">← Back to explore</Link>
      </section>
    </main>
  )
}
