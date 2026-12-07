import { Dropdown, type CommonSelectProps } from './select/Dropdown'

interface SelectControlProps extends CommonSelectProps {
  onValueChange: (value: string) => void
  value: string
}

interface MultiSelectControlProps extends CommonSelectProps {
  onValuesChange: (values: string[]) => void
  selectedLabel?: string
  values: string[]
}

export function SelectControl({ onValueChange, value, ...props }: SelectControlProps) {
  return (
    <Dropdown
      {...props}
      multiple={false}
      onChange={onValueChange}
      values={[value]}
    />
  )
}

export function MultiSelectControl({
  onValuesChange,
  selectedLabel,
  values,
  ...props
}: MultiSelectControlProps) {
  function toggleValue(value: string) {
    onValuesChange(values.includes(value)
      ? values.filter((current) => current !== value)
      : [...values, value])
  }

  return (
    <Dropdown
      {...props}
      multiple
      onChange={toggleValue}
      selectedLabel={selectedLabel}
      values={values}
    />
  )
}
