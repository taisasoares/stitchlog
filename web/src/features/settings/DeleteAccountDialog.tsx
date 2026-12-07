import { useState } from 'react'
import { toast } from 'react-toastify'
import { getApiErrorCode, getApiErrorMessage } from '../../services/apiClient'
import { clearStoredSession } from '../../services/authStorage'
import { deleteAccount } from '../../services/usersApi'
import { EditorModal } from '../../components/ui/EditorModal'
import { Field } from '../../components/ui/Field'

interface Props {
  onClose: () => void
  open: boolean
  userId: number
}

export function DeleteAccountDialog({ onClose, open, userId }: Props) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  function close() {
    if (deleting) return
    setPassword('')
    setError('')
    onClose()
  }

  async function confirm() {
    if (deleting) return
    if (!password) {
      setError('Informe sua senha.')
      return
    }
    setDeleting(true)
    try {
      await deleteAccount(userId, password)
      clearStoredSession()
      window.location.replace('/register')
    } catch (requestError) {
      const message = getApiErrorMessage(requestError)
      if (getApiErrorCode(requestError) === 'CURRENT_PASSWORD_INVALID') setError(message)
      else toast.error(message)
      setDeleting(false)
    }
  }

  return (
    <div className="delete-account-dialog">
      <EditorModal
        kicker="Ação definitiva"
        onClose={close}
        onSubmit={() => void confirm()}
        open={open}
        submitDisabled={deleting}
        submitLabel={deleting ? 'Excluindo…' : 'Excluir definitivamente'}
        title="Excluir sua conta?"
      >
        <p>Suas receitas, catálogos, execuções e imagens serão apagados. Digite sua senha para confirmar.</p>
        <Field
          autoComplete="current-password"
          data-autofocus
          error={error}
          label="Senha atual"
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          value={password}
        />
      </EditorModal>
    </div>
  )
}
