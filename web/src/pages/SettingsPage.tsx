import { LogOut, ShieldCheck, Tags, Trash2, UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../auth/useAuth'
import { formatMonthYear } from '../domain/format'
import { Avatar } from '../features/settings/Avatar'
import { ListsTab } from '../features/settings/ListsTab'
import { ProfileTab } from '../features/settings/ProfileTab'
import { SecurityTab } from '../features/settings/SecurityTab'
import { TrashTab } from '../features/settings/TrashTab'
import { getUser } from '../services/usersApi'

const TABS = [
  { key: 'profile', label: 'Perfil', icon: UserRound },
  { key: 'security', label: 'Segurança', icon: ShieldCheck },
  { key: 'lists', label: 'Minhas listas', icon: Tags },
  { key: 'trash', label: 'Lixeira', icon: Trash2 },
] as const

export function SettingsPage() {
  const { logout, updateUser, user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const userId = user?.id ?? null
  const activeTab = TABS.find((tab) => tab.key === searchParams.get('tab'))?.key ?? 'profile'

  useEffect(() => {
    if (userId === null) return
    const controller = new AbortController()
    getUser(userId, controller.signal).then(updateUser).catch(() => {})
    return () => controller.abort()
  }, [updateUser, userId])

  if (!user) return null

  function handleLogout() {
    logout()
    toast.info('Sessão encerrada com segurança.')
    navigate('/login', { replace: true })
  }

  return (
    <section aria-labelledby="settings-title" className="settings-page">
      <h1 id="settings-title">Configurações</h1>
      <div className="settings-layout">
        <aside className="settings-sidebar">
          <div className="settings-identity">
            <Avatar name={user.name} />
            <div>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
              <small>desde {formatMonthYear(user.created_at)}</small>
            </div>
          </div>
          <nav aria-label="Seções das configurações" className="settings-menu">
            {TABS.map(({ icon: Icon, key, label }) => (
              <Link
                aria-current={key === activeTab ? 'page' : undefined}
                key={key}
                replace
                to={key === 'profile' ? '/settings' : `/settings?tab=${key}`}
              >
                <Icon aria-hidden="true" size={18} />{label}
              </Link>
            ))}
          </nav>
          <button className="settings-logout" onClick={handleLogout} type="button">
            <LogOut aria-hidden="true" size={18} />Sair da conta
          </button>
        </aside>

        <div className="settings-content">
          {activeTab === 'profile' && <ProfileTab user={user} />}
          {activeTab === 'security' && <SecurityTab user={user} />}
          {activeTab === 'lists' && <ListsTab />}
          {activeTab === 'trash' && <TrashTab />}
        </div>
      </div>
    </section>
  )
}
