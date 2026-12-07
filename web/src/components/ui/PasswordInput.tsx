import { Eye, EyeOff } from 'lucide-react'
import { useState, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

export function PasswordInput(input: Props) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <div className="password-input">
      <input
        {...input}
        autoCapitalize="none"
        spellCheck={false}
        type={visible ? 'text' : 'password'}
      />
      <button
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        onClick={() => setVisible((current) => !current)}
        type="button"
      >
        <Icon aria-hidden="true" size={20} />
      </button>
    </div>
  )
}
