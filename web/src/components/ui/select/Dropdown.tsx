import { Check, ChevronDown, Plus } from 'lucide-react'
import { useEffect, useId, useRef, useState, type AriaAttributes } from 'react'
import { useFloatingPopover } from './useFloatingPopover'
import { useListboxNavigation } from './useListboxNavigation'

interface SelectOption {
  label: string
  value: string
}

interface SelectAction {
  label: string
  onSelect: () => void
}

export interface CommonSelectProps {
  action?: SelectAction
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
  'aria-label'?: string
  disabled?: boolean
  floating?: boolean
  id?: string
  options: SelectOption[]
  placeholder: string
  required?: boolean
}

interface DropdownProps extends CommonSelectProps {
  multiple: boolean
  onChange: (value: string) => void
  selectedLabel?: string
  values: string[]
}

export function Dropdown({
  action,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-label': ariaLabel,
  disabled = false,
  floating = false,
  id,
  multiple,
  onChange,
  options,
  placeholder,
  required = false,
  selectedLabel,
  values,
}: DropdownProps) {
  const generatedId = useId()
  const controlId = id ?? `select-${generatedId}`
  const listboxId = `${controlId}-listbox`
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const { activeIndex, setActiveIndex, handleKeyDown } = useListboxNavigation({
    count: options.length,
    onChoose: (index) => choose(options[index].value),
    onOpen: openDropdown,
    open,
  })
  const floatingStyle = useFloatingPopover({ enabled: floating, open, optionCount: options.length, popoverRef, triggerRef })
  const selectedOption = options.find((option) => values.includes(option.value))
  const displayValue = multiple
    ? selectedLabel ?? placeholder
    : selectedOption?.label ?? placeholder

  const isPlaceholder = multiple ? values.length === 0 : !selectedOption?.value

  useEffect(() => {
    if (!open) return
    function closeWhenOutside(event: Event) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }

    document.addEventListener('pointerdown', closeWhenOutside)
    document.addEventListener('focusin', closeWhenOutside)
    return () => {
      document.removeEventListener('pointerdown', closeWhenOutside)
      document.removeEventListener('focusin', closeWhenOutside)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    document.getElementById(`${listboxId}-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, listboxId, open])

  function openDropdown() {
    setActiveIndex(Math.max(0, options.findIndex((option) => values.includes(option.value))))
    setOpen(true)
  }

  function choose(value: string) {
    onChange(value)
    if (!multiple) setOpen(false)
  }

  return (
    <div
      className={`select-control${open ? ' is-open' : ''}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          setOpen(false)
        }
      }}
      ref={wrapperRef}
    >
      <button
        aria-activedescendant={open && options[activeIndex]
          ? `${listboxId}-option-${activeIndex}`
          : undefined}
        aria-controls={listboxId}
        aria-describedby={ariaDescribedBy}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-invalid={ariaInvalid}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        className="select-trigger"
        disabled={disabled}
        id={controlId}
        onClick={() => { if (open) setOpen(false); else openDropdown() }}
        onKeyDown={handleKeyDown}
        role="combobox"
        ref={triggerRef}
        type="button"
      >
        <span className={isPlaceholder ? 'is-placeholder' : undefined}>{displayValue}</span>
        <ChevronDown aria-hidden="true" className="select-control-icon" size={18} strokeWidth={2} />
      </button>
      {open && (
        <div
          className={`select-popover${floating ? ' is-floating' : ''}`}
          popover={floating ? 'manual' : undefined}
          ref={popoverRef}
          style={floating ? floatingStyle ?? { visibility: 'hidden' } : undefined}
        >
          <div
            aria-multiselectable={multiple || undefined}
            className="select-options"
            id={listboxId}
            role="listbox"
          >
            {options.map((option, index) => {
              const selected = values.includes(option.value)
              return (
                <button
                  aria-selected={selected}
                  className={`select-option${index === activeIndex ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
                  id={`${listboxId}-option-${index}`}
                  key={option.value}
                  onClick={() => choose(option.value)}
                  onMouseEnter={() => setActiveIndex(index)}
                  role="option"
                  tabIndex={-1}
                  type="button"
                >
                  <span>{option.label}</span>
                  {selected && <Check aria-hidden="true" size={17} strokeWidth={2.4} />}
                </button>
              )
            })}
          </div>
          {action && (
            <div className="select-action-wrap">
              <button
                className="select-action"
                onClick={() => { setOpen(false); action.onSelect() }}
                type="button"
              >
                <Plus aria-hidden="true" size={18} strokeWidth={2.4} />
                {action.label}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
