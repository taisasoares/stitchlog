import { UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'react-toastify'
import { useAuth } from '../../auth/useAuth'
import { FIELD_LIMITS } from '../../domain/limits'
import { getApiErrorCode, getApiErrorMessage } from '../../services/apiClient'
import { updateUserAccount } from '../../services/usersApi'
import type { PublicUser } from '../../types/auth'
import { Field } from '../../components/ui/Field'
import { SettingsCard } from './SettingsCard'

export function ProfileTab({ user }: { user: PublicUser }) {
  return <DetailsCard key={`${user.name}|${user.email}`} user={user} />
}

interface Errors {
  name?: string
  email?: string
  currentPassword?: string
}

function DetailsCard({ user }: { user: PublicUser }) {
  const { updateUser } = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [currentPassword, setCurrentPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const emailChanged = email.trim().toLowerCase() !== user.email.toLowerCase()
  const dirty = emailChanged || name.trim() !== user.name

  async function submit(event: FormEvent) {
    event.preventDefault()
    const found: Errors = {
      name: name.trim() ? undefined : 'Informe seu nome.',
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? undefined : 'Informe um e-mail válido.',
      currentPassword: emailChanged && !currentPassword ? 'Informe a senha atual para trocar o e-mail.' : undefined,
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return

    setSaving(true)
    try {
      const saved = await updateUserAccount(user.id, {
        name: name.trim(),
        email: email.trim(),
        ...(emailChanged && { currentPassword }),
      })
      toast.success('Perfil atualizado.')
      updateUser(saved)
    } catch (requestError) {
      const code = getApiErrorCode(requestError)
      const message = getApiErrorMessage(requestError)
      if (code === 'CURRENT_PASSWORD_INVALID') setErrors({ currentPassword: message })
      else if (code === 'EMAIL_ALREADY_EXISTS') setErrors({ email: message })
      else toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsCard description="Como você aparece e acessa sua conta." icon={UserRound} title="Dados pessoais">
      <form className="settings-form" noValidate onSubmit={submit}>
        <Field autoComplete="name" error={errors.name} label="Nome" maxLength={FIELD_LIMITS.userName} onChange={(event) => setName(event.target.value)} value={name} />
        <Field autoComplete="email" error={errors.email} label="E-mail" maxLength={FIELD_LIMITS.email} onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
        {emailChanged && (
          <Field autoComplete="current-password" error={errors.currentPassword} help="Necessária para trocar o e-mail." label="Senha atual" onChange={(event) => setCurrentPassword(event.target.value)} type="password" value={currentPassword} />
        )}
        <button className="primary-button" disabled={!dirty || saving} type="submit">
          {saving ? 'Salvando…' : 'Salvar alterações'}
        </button>
      </form>
    </SettingsCard>
  )
}
