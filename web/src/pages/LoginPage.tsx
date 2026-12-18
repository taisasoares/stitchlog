import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { PasswordInput } from '../components/ui/PasswordInput'
import { formatCountdown } from '../domain/loginBlock'
import { useLoginBlock } from '../hooks/useLoginBlock'
import { getApiErrorMessage, getRetryAfterSeconds } from '../services/apiClient'

interface LoginLocationState {
  from?: { pathname: string; search?: string; hash?: string }
}

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const loginBlock = useLoginBlock(email, () => setError(''))

  const state = location.state as LoginLocationState | null
  const from = state?.from
  const destination = from
    ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
    : '/recipes'

  if (isAuthenticated) return <Navigate to={destination} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loginBlock.blocked) return
    setError('')
    setIsSubmitting(true)

    try {
      await login({ email: email.trim(), password })
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
      const retryAfter = getRetryAfterSeconds(requestError)
      if (retryAfter) loginBlock.start(email, retryAfter)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-page" aria-labelledby="login-title">
      <div className="auth-card">
        <p className="eyebrow">Área do usuário</p>
        <h1 id="login-title">Entre no StitchLog</h1>
        <p className="auth-intro">Acesse suas receitas, favoritos e execuções salvas.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">E-mail</label>
          <input
            autoComplete="email"
            id="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />

          <label htmlFor="password">Senha</label>
          <PasswordInput
            autoComplete="current-password"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            value={password}
          />

          {error && <p className="error-message" role="alert">{error}</p>}

          <button className="primary-button" disabled={isSubmitting || loginBlock.blocked} type="submit">
            {loginBlock.blocked
              ? `Tente novamente em ${formatCountdown(loginBlock.secondsLeft)}`
              : isSubmitting ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p className="auth-switch">Ainda não tem conta? <Link state={state} to="/register">Criar conta</Link></p>
      </div>
    </section>
  )
}
