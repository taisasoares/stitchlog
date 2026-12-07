import { CheckCircle2, Clock3, FolderOpen, Play, Search } from 'lucide-react'
import { PiYarn } from 'react-icons/pi'
import { Link, useSearchParams } from 'react-router-dom'
import { InfiniteScroll } from '../components/ui/InfiniteScroll'
import { LinkTabs } from '../components/ui/LinkTabs'
import { ExecutionList } from '../features/executions/ExecutionList'
import { useInfiniteList } from '../hooks/useInfiniteList'
import { listExecutions } from '../services/executionsApi'

const GROUPS = [
  { status: 'in_progress', label: 'Em andamento', icon: Clock3, empty: 'Nenhum projeto em andamento.' },
  { status: 'completed', label: 'Concluídos', icon: CheckCircle2, empty: 'Os projetos concluídos aparecerão aqui.' },
] as const

export function ExecutionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('q') ?? ''
  const query = search.trim()
  const active = GROUPS[searchParams.get('status') === 'completed' ? 1 : 0]
  const list = useInfiniteList(
    JSON.stringify([active.status, query]),
    (page, signal) => listExecutions({ status: active.status, search: query || undefined, ...page }, signal),
    { typing: Boolean(query) },
  )
  const { error, loading, latest } = list
  const empty = !loading && !error && !query
    && latest?.counts.in_progress === 0 && latest.counts.completed === 0

  function setSearch(value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set('q', value)
      else next.delete('q')
      return next
    }, { replace: true })
  }

  function tabAddress(status: 'in_progress' | 'completed') {
    const params = new URLSearchParams()
    if (status === 'completed') params.set('status', status)
    if (search) params.set('q', search)
    return params.size ? `/executions?${params}` : '/executions'
  }

  return (
    <section aria-labelledby="executions-title" className="executions-page">
      <header className="executions-header">
        <div>
          <p className="eyebrow">Meu progresso</p>
          <h1 id="executions-title">Meus projetos</h1>
        </div>
        {latest && !empty && (
          <Link className="secondary-action" to="/recipes"><Play aria-hidden="true" size={18} />Explorar receitas</Link>
        )}
      </header>

      {loading && !latest && (
        <div className="executions-loading" aria-live="polite" role="status">
          <p>Carregando seus projetos…</p>
          <div aria-hidden="true">
            {[0, 1, 2].map((item) => <div className="execution-row-skeleton" key={item} />)}
          </div>
        </div>
      )}

      {error && (
        <div className="executions-error" role="alert">
          <FolderOpen aria-hidden="true" size={34} />
          <h2>Não foi possível carregar seus projetos</h2>
          <p>{error}</p>
          <Link className="secondary-action" to="/recipes">Voltar às receitas</Link>
        </div>
      )}

      {empty && (
        <div className="executions-empty">
          <span aria-hidden="true"><PiYarn className="yarn-icon" /></span>
          <h2>Seu próximo projeto começa com uma receita</h2>
          <p>Escolha uma receita e inicie a execução para acompanhar seu progresso por aqui.</p>
          <Link className="primary-action" to="/recipes"><Play aria-hidden="true" size={18} />Explorar receitas</Link>
        </div>
      )}

      {latest && !empty && (
        <>
          <LinkTabs
            label="Situação dos projetos"
            tabs={GROUPS.map((group) => ({
              active: group === active,
              count: latest.counts[group.status],
              icon: group.icon,
              label: group.label,
              to: tabAddress(group.status),
            }))}
          />
          <label className="executions-search">
            <Search aria-hidden="true" size={18} />
            <input
              aria-label="Buscar projeto pelo nome"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar projeto pelo nome…"
              type="search"
              value={search}
            />
          </label>
          {loading && <div aria-label="Carregando projetos" className="execution-row-skeleton" role="status" />}
          {!loading && !error && list.total === 0 && (
            <p className="executions-none" role="status">
              {query ? `Nenhum projeto com “${query}” nesta aba.` : active.empty}
            </p>
          )}
          {list.items.length > 0 && <ExecutionList executions={list.items} />}
          <InfiniteScroll
            error={list.moreError}
            hasMore={list.hasMore}
            loading={list.loadingMore}
            onLoadMore={() => void list.loadMore()}
          />
        </>
      )}
    </section>
  )
}
