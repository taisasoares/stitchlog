import { useSearchParams } from 'react-router-dom'
import { LinkTabs } from '../../components/ui/LinkTabs'
import { CatalogPanel } from './lists/CatalogPanel'
import { CATALOGS } from './lists/catalogs'
import { useCatalog } from './lists/useCatalog'

export function ListsTab() {
  const [searchParams] = useSearchParams()
  const states = [useCatalog(CATALOGS[0]), useCatalog(CATALOGS[1]), useCatalog(CATALOGS[2])]
  const active = Math.max(0, CATALOGS.findIndex(({ key }) => key === searchParams.get('list')))

  return (
    <>
      <LinkTabs
        label="Listas"
        tabs={CATALOGS.map(({ icon, key, title }, index) => ({
          active: index === active,
          count: states[index].loading || states[index].error ? undefined : states[index].items.length,
          icon,
          label: title,
          to: `/settings?tab=lists&list=${key}`,
        }))}
      />
      <CatalogPanel catalog={CATALOGS[active]} key={CATALOGS[active].key} state={states[active]} />
    </>
  )
}
