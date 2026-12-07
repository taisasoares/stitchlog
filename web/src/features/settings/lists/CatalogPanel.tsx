import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { CreateOptionDialog } from '../../../components/ui/CreateOptionDialog'
import { IconAction, ItemActions } from '../../../components/ui/ItemActions'
import { SortableList } from '../../../components/ui/SortableList'
import { SettingsCard } from '../SettingsCard'
import type { Catalog, CatalogItem } from './catalogs'
import type { CatalogState } from './useCatalog'

export function CatalogPanel({ catalog, state }: { catalog: Catalog; state: CatalogState }) {
  const { icon, label, masculine, title } = catalog
  const { error, items, loading, remove, reorder, save } = state
  const [editing, setEditing] = useState<CatalogItem | 'new' | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CatalogItem | null>(null)
  const renameTarget = editing === 'new' ? null : editing

  return (
    <SettingsCard
      action={(
        <button className="catalog-add" onClick={() => setEditing('new')} type="button">
          <Plus aria-hidden="true" size={18} />{masculine ? 'Novo' : 'Nova'} {label}
        </button>
      )}
      className="catalog-panel"
      description="Arraste para definir a ordem em que aparecem no app."
      icon={icon}
      title={title}
    >
      {loading && <p className="catalog-status" role="status">Carregando…</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      {!loading && !error && items.length === 0 && <p className="catalog-status">{catalog.emptyText}</p>}

      {items.length > 0 && (
        <SortableList
          className="catalog-list catalog-sortable"
          getId={(item) => item.id}
          getLabel={(item) => item.name}
          items={items}
          onReorder={reorder}
          renderItem={(item) => (
            <>
              <span>{item.name}</span>
              <ItemActions>
                <IconAction icon={Pencil} label={`Renomear ${item.name}`} onClick={() => setEditing(item)} />
                <IconAction danger icon={Trash2} label={`Excluir ${item.name}`} onClick={() => setDeleteTarget(item)} />
              </ItemActions>
            </>
          )}
        />
      )}

      <CreateOptionDialog
        description={renameTarget ? 'O novo nome aparece em todas as receitas.' : `${masculine ? 'Ele' : 'Ela'} ficará disponível nas suas receitas.`}
        initialName={renameTarget?.name}
        label={label}
        masculine={masculine}
        maxLength={catalog.maxLength}
        onClose={() => setEditing(null)}
        onCreate={(name) => save(name, renameTarget)}
        open={editing !== null}
      />
      <ConfirmDialog
        confirmLabel="Excluir"
        description={`“${deleteTarget?.name ?? ''}” será excluíd${masculine ? 'o' : 'a'}. ${catalog.deleteWarning}`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => { if (deleteTarget) await remove(deleteTarget.id) }}
        open={Boolean(deleteTarget)}
        title={`Excluir ${label}?`}
      />
    </SettingsCard>
  )
}
