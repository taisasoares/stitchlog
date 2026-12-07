const longDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' })
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })

const shortDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const time = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' })

export const formatLongDate = (value: string) => longDate.format(new Date(value))

const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric' })

export const formatMonthYear = (value: string) => monthYear.format(new Date(value))

export const formatDate = (value: string) => shortDate.format(new Date(value))

export const formatTime = (value: string) => time.format(new Date(value))

export const formatDateTime = (value: string) => dateTime.format(new Date(value))

export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export const formatFileSize = (size: number) =>
  `${(size / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`

export function formatDuration(start: string, end: string): string {
  const day = (value: string) => new Date(value).setHours(0, 0, 0, 0)
  const days = Math.round((day(end) - day(start)) / 86_400_000)
  return days <= 0 ? 'no mesmo dia' : `em ${plural(days, 'dia', 'dias')}`
}
