import { Moon, Settings, Sun } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { useScrollMemory } from '../../hooks/useScrollMemory'
import { useTheme } from '../../hooks/useTheme'
import { storeTheme } from '../../services/themeStorage'

export function AppLayout() {
  useScrollMemory()
  const { isAuthenticated } = useAuth()
  const theme = useTheme()
  const themeLabel = theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'

  const themeButton = (
    <button
      aria-label={themeLabel}
      className="theme-toggle"
      onClick={() => storeTheme(theme === 'dark' ? 'light' : 'dark')}
      title={themeLabel}
      type="button"
    >
      {theme === 'dark' ? <Sun aria-hidden="true" size={20} /> : <Moon aria-hidden="true" size={20} />}
    </button>
  )

  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink className="brand" to="/recipes">StitchLog</NavLink>
        <nav aria-label="Navegação principal" className="app-nav">
          {isAuthenticated ? (
            <>
              <NavLink to="/recipes">Receitas</NavLink>
              <NavLink to="/executions">Execuções</NavLink>
              {themeButton}
              <NavLink
                aria-label="Configurações"
                className="settings-nav-link"
                title="Configurações"
                to="/settings"
              >
                <Settings aria-hidden="true" size={21} strokeWidth={2} />
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/login">Entrar</NavLink>
              <NavLink to="/register">Criar conta</NavLink>
              {themeButton}
            </>
          )}
        </nav>
      </header>
      <main className="app-content"><Outlet /></main>
    </div>
  )
}
