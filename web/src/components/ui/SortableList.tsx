import {
  closestCenter,
  type CollisionDetection,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { ReactNode } from 'react'

interface SortableListProps<T> {
  className: string
  getId: (item: T) => number | string
  getLabel: (item: T) => string
  items: T[]
  onReorder: (items: T[]) => void
  renderItem: (item: T) => ReactNode
}

const collisionDetection: CollisionDetection = (args) => {
  if (args.pointerCoordinates) return closestCenter(args)
  const { collisionRect, droppableContainers, droppableRects } = args
  return droppableContainers
    .flatMap((droppableContainer) => {
      const rect = droppableRects.get(droppableContainer.id)
      if (!rect) return []
      const value = Math.min(
        Math.abs(rect.top - collisionRect.top),
        Math.abs(rect.bottom - collisionRect.bottom),
      )
      return [{ id: droppableContainer.id, data: { droppableContainer, value } }]
    })
    .sort((first, second) => first.data.value - second.data.value)
}

export function SortableList<T>({
  className,
  getId,
  getLabel,
  items,
  onReorder,
  renderItem,
}: SortableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = items.map(getId)
  const indexOf = (id: UniqueIdentifier) => ids.indexOf(id)
  const labelOf = (id: UniqueIdentifier) => {
    const item = items[indexOf(id)]
    return item === undefined ? 'item' : getLabel(item)
  }
  const place = (id: UniqueIdentifier) => `posição ${indexOf(id) + 1} de ${ids.length}`
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${labelOf(active.id)} selecionado, ${place(active.id)}.`,
    onDragOver: ({ active, over }) => over ? `${labelOf(active.id)} na ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) => over ? `${labelOf(active.id)} solto na ${place(over.id)}.` : undefined,
    onDragCancel: ({ active }) => `Movimento de ${labelOf(active.id)} cancelado.`,
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    onReorder(arrayMove(items, indexOf(active.id), indexOf(over.id)))
  }

  return (
    <DndContext
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: 'Para reordenar, pressione espaço, mova com as setas e pressione espaço para soltar. Esc cancela.',
        },
      }}
      collisionDetection={collisionDetection}
      onDragEnd={handleDragEnd}
      sensors={sensors}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((item) => (
            <SortableItem id={getId(item)} key={getId(item)} label={getLabel(item)}>
              {renderItem(item)}
            </SortableItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({ children, id, label }: { children: ReactNode; id: number | string; label: string }) {
  const {
    attributes, isDragging, listeners, setActivatorNodeRef, setNodeRef, transform, transition,
  } = useSortable({ id })

  return (
    <li
      className={isDragging ? 'is-dragging' : undefined}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label={`Reordenar ${label}`}
        aria-roledescription="item reordenável"
        className="drag-handle"
        ref={setActivatorNodeRef}
        title={`Reordenar ${label}`}
        type="button"
      >
        <GripVertical aria-hidden="true" size={18} />
      </button>
      {children}
    </li>
  )
}
