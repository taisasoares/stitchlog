import { LockKeyhole } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/useAuth'
import { getApiErrorMessage } from '../../services/apiClient'
import { Dialog } from '../ui/Dialog'
import { PasswordInput } from '../ui/PasswordInput'

export function SessionExpiredDialog() {
  const { expired, login, logout, user } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ email: user!.email, password })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      busy
      className="create-option-dialog"
      labelledBy="session-expired-title"
      onClose={() => {}}
      onOpen={() => { setPassword(''); setError('') }}
      open={expired}
    >
      {expired && (
        <form onSubmit={handleSubmit}>
          <div className="dialog-heading">
            <span aria-hidden="true"><LockKeyhole size={20} strokeWidth={2.2} /></span>
            <div>
              <h2 id="session-expired-title">Sua sessão expirou</h2>
              <p>Digite a senha de {user?.email} para continuar. Depois, salve novamente.</p>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="session-password">Senha</label>
            <PasswordInput
              autoComplete="current-password"
              autoFocus
              id="session-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              value={password}
            />
            {error && <small className="field-error" role="alert">{error}</small>}
          </div>
          <div className="dialog-actions">
            <button className="secondary-action" disabled={submitting} onClick={logout} type="button">Sair sem salvar</button>
            <button className="primary-button" disabled={submitting} type="submit">
              {submitting ? 'Entrando…' : 'Entrar'}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
