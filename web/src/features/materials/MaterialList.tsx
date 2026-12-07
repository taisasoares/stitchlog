import type { ReactNode } from 'react'
import { SortableList } from '../../components/ui/SortableList'
import type { RecipeMaterial } from '../../types/material'

interface Props {
  items: RecipeMaterial[]
  onReorder?: (items: RecipeMaterial[]) => void
  renderActions?: (item: RecipeMaterial) => ReactNode
}

export function MaterialList({ items, onReorder, renderActions }: Props) {
  if (items.length === 0) return null
  const renderRow = (item: RecipeMaterial) => <MaterialRow actions={renderActions?.(item)} item={item} />

  if (onReorder) {
    return (
      <SortableList
        className="materials-list"
        getId={(item) => item.id}
        getLabel={(item) => item.name}
        items={items}
        onReorder={onReorder}
        renderItem={renderRow}
      />
    )
  }
  return (
    <ul className="materials-list">
      {items.map((item) => <li key={item.id}>{renderRow(item)}</li>)}
    </ul>
  )
}

function MaterialRow({ actions, item }: { actions?: ReactNode; item: RecipeMaterial }) {
  return (
    <div className="material-row">
      <span className="material-list-marker" aria-hidden="true" />
      <div className="material-list-copy">
        <h3>{item.name}</h3>
        {item.notes && (
          <p className="material-notes">
            <span className="visually-hidden">Observações: </span>
            {item.notes}
          </p>
        )}
      </div>
      {item.quantity !== null && (
        <span className="material-quantity">
          <span className="visually-hidden">Quantidade: </span>x{item.quantity}
        </span>
      )}
      {actions}
    </div>
  )
}
