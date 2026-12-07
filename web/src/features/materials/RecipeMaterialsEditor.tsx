import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'react-toastify'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { CreateOptionDialog } from '../../components/ui/CreateOptionDialog'
import { IconAction, ItemActions } from '../../components/ui/ItemActions'
import { SectionAddButton } from '../../components/ui/SectionAddButton'
import { FIELD_LIMITS } from '../../domain/limits'
import { useAsync } from '../../hooks/useAsync'
import { createMaterial, listMaterials } from '../../services/materialsApi'
import type { RecipeMaterial } from '../../types/material'
import { MaterialFormModal } from './MaterialFormModal'
import { MaterialList } from './MaterialList'
import { MaterialsFrame } from './MaterialsFrame'

const emptyForm = { materialId: '', quantity: '', notes: '' }

interface Props {
  items: RecipeMaterial[]
  onChange: (items: RecipeMaterial[]) => void
}

export function RecipeMaterialsEditor({ items, onChange }: Props) {
  const { data: catalog = [], error: loadError, loading, setData: setCatalog } = useAsync(listMaterials, 'materials')
  const [target, setTarget] = useState<number | 'new' | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<RecipeMaterial | null>(null)

  const editingItem = typeof target === 'number' ? items.find((item) => item.id === target) : undefined
  const available = catalog.filter((material) => !items.some(({ id }) => id === material.id))

  function openModal(item?: RecipeMaterial) {
    setForm(item
      ? { materialId: String(item.id), quantity: item.quantity?.toString() ?? '', notes: item.notes ?? '' }
      : emptyForm)
    setTarget(item?.id ?? 'new')
  }

  function save(saved: RecipeMaterial) {
    onChange(editingItem
      ? items.map((item) => item.id === saved.id ? saved : item)
      : [...items, saved])
    setTarget(null)
  }

  async function addToCatalog(name: string) {
    const material = await createMaterial(name)
    setCatalog((current = []) => [...current, material])
    setForm((current) => ({ ...current, materialId: String(material.id) }))
    toast.success('Material cadastrado.')
  }

  async function remove() {
    if (deleteTarget) onChange(items.filter(({ id }) => id !== deleteTarget.id))
  }

  return (
    <MaterialsFrame
      action={(
        <SectionAddButton
          disabled={loading || Boolean(loadError)}
          label="Adicionar material"
          onClick={() => openModal()}
        />
      )}
      count={items.length}
      emptyHint={items.length === 0 ? 'Use o botão + para montar a lista.' : undefined}
    >
      {loadError && <p className="error-message details-inline-alert" role="alert">{loadError}</p>}
      <MaterialList
        items={items}
        onReorder={onChange}
        renderActions={(item) => (
          <ItemActions>
            <IconAction icon={Pencil} label={`Editar ${item.name}`} onClick={() => openModal(item)} />
            <IconAction danger icon={Trash2} label={`Remover ${item.name}`} onClick={() => setDeleteTarget(item)} />
          </ItemActions>
        )}
      />

      <MaterialFormModal
        available={available}
        catalogIsEmpty={catalog.length === 0}
        editing={editingItem}
        onChange={(changes) => setForm((current) => ({ ...current, ...changes }))}
        onClose={() => setTarget(null)}
        onRequestNew={() => setCreating(true)}
        onSave={save}
        open={target !== null}
        values={form}
      />

      <CreateOptionDialog
        label="material"
        masculine
        maxLength={FIELD_LIMITS.materialName}
        onClose={() => setCreating(false)}
        onCreate={addToCatalog}
        open={creating}
      />

      <ConfirmDialog
        confirmLabel="Remover item"
        description={`“${deleteTarget?.name ?? 'Este item'}” sairá da lista desta receita quando você salvar.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        open={Boolean(deleteTarget)}
        pendingLabel="Removendo…"
        title="Remover material?"
      />
    </MaterialsFrame>
  )
}
