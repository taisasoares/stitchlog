import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../auth/useAuth'
import { PasswordInput } from '../components/ui/PasswordInput'
import { getApiErrorMessage } from '../services/apiClient'
import { registerAccount } from '../services/authApi'
import { FIELD_LIMITS } from '../domain/limits'
import { confirmationError, PASSWORD_HELP, passwordRuleError } from '../domain/password'

const emptyForm = { name: '', email: '', password: '', confirmation: '' }

export function RegisterPage() {
  const { isAuthenticated, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isAuthenticated) return <Navigate to="/recipes" replace />

  function update(field: keyof typeof emptyForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim()
    const validationError = name
      ? passwordRuleError(form.password) || confirmationError(form.password, form.confirmation)
      : 'Informe seu nome.'
    setError(validationError)
    if (validationError) return

    setIsSubmitting(true)
    try {
      await registerAccount({ name, email, password: form.password })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
      setIsSubmitting(false)
      return
    }

    try {
      await login({ email, password: form.password })
      toast.success('Conta criada. Sua biblioteca está pronta.')
    } catch {
      toast.warning('Conta criada. Entre com seu e-mail e senha.')
      navigate('/login', { replace: true, state: location.state })
    }
  }

  return (
    <section className="auth-page" aria-labelledby="register-title">
      <div className="auth-card">
        <p className="eyebrow">Nova conta</p>
        <h1 id="register-title">Crie sua biblioteca</h1>
        <p className="auth-intro">Suas receitas, materiais e execuções ficam visíveis somente para você.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="register-name">Nome</label>
          <input
            autoComplete="name"
            id="register-name"
            maxLength={FIELD_LIMITS.userName}
            onChange={(event) => update('name', event.target.value)}
            required
            value={form.name}
          />

          <label htmlFor="register-email">E-mail</label>
          <input
            autoComplete="email"
            id="register-email"
            maxLength={FIELD_LIMITS.email}
            onChange={(event) => update('email', event.target.value)}
            required
            type="email"
            value={form.email}
          />

          <label htmlFor="register-password">Senha</label>
          <PasswordInput
            aria-describedby="register-password-help"
            autoComplete="new-password"
            id="register-password"
            minLength={FIELD_LIMITS.passwordMinLength}
            onChange={(event) => update('password', event.target.value)}
            required
            value={form.password}
          />
          <small className="field-help" id="register-password-help">{PASSWORD_HELP}</small>

          <label htmlFor="register-confirmation">Confirmar senha</label>
          <PasswordInput
            autoComplete="new-password"
            id="register-confirmation"
            onChange={(event) => update('confirmation', event.target.value)}
            required
            value={form.confirmation}
          />

          {error && <p className="error-message" role="alert">{error}</p>}

          <button className="primary-button" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Criando conta…' : 'Criar conta'}
          </button>
        </form>
        <p className="auth-switch">Já tem conta? <Link state={location.state} to="/login">Entrar</Link></p>
      </div>
    </section>
  )
}
