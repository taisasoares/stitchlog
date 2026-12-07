import { KeyRound, TriangleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'react-toastify'
import { confirmationError, PASSWORD_HELP, passwordRuleError } from '../../domain/password'
import { getApiErrorCode, getApiErrorMessage } from '../../services/apiClient'
import { updateUserAccount } from '../../services/usersApi'
import type { PublicUser } from '../../types/auth'
import { DeleteAccountDialog } from './DeleteAccountDialog'
import { Field } from '../../components/ui/Field'
import { SettingsCard } from './SettingsCard'

const emptyForm = { current: '', password: '', confirmation: '' }
type Errors = Partial<typeof emptyForm>

export function SecurityTab({ user }: { user: PublicUser }) {
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const field = (key: keyof typeof emptyForm) => ({
    error: errors[key],
    onChange: (event: { target: { value: string } }) => setForm((current) => ({ ...current, [key]: event.target.value })),
    type: 'password',
    value: form[key],
  })

  async function submit(event: FormEvent) {
    event.preventDefault()
    const found: Errors = {
      current: form.current ? undefined : 'Informe a senha atual.',
      password: passwordRuleError(form.password) || undefined,
      confirmation: confirmationError(form.password, form.confirmation) || undefined,
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return

    setSaving(true)
    try {
      await updateUserAccount(user.id, {
        name: user.name,
        email: user.email,
        password: form.password,
        currentPassword: form.current,
      })
      setForm(emptyForm)
      toast.success('Senha alterada.')
    } catch (requestError) {
      const message = getApiErrorMessage(requestError)
      if (getApiErrorCode(requestError) === 'CURRENT_PASSWORD_INVALID') setErrors({ current: message })
      else toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <SettingsCard description="Use uma senha que você não usa em outros lugares." icon={KeyRound} title="Alterar senha">
        <form className="settings-form" noValidate onSubmit={submit}>
          <input autoComplete="username" hidden readOnly value={user.email} />
          <Field autoComplete="current-password" label="Senha atual" {...field('current')} />
          <Field autoComplete="new-password" help={PASSWORD_HELP} label="Nova senha" {...field('password')} />
          <Field autoComplete="new-password" label="Confirmar nova senha" {...field('confirmation')} />
          <button className="primary-button" disabled={saving} type="submit">
            {saving ? 'Salvando…' : 'Alterar senha'}
          </button>
        </form>
      </SettingsCard>

      <SettingsCard className="is-danger" description="Apaga a conta, as receitas, as execuções e as imagens. Não há como desfazer." icon={TriangleAlert} title="Excluir conta">
        <button className="danger-button" onClick={() => setDeleting(true)} type="button">Excluir minha conta</button>
      </SettingsCard>
      <DeleteAccountDialog onClose={() => setDeleting(false)} open={deleting} userId={user.id} />
    </>
  )
}
