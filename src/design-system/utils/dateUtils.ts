import dayjs from 'dayjs'

export function formatDate(value?: string | Date | null, pattern = 'DD MMM YYYY'): string {
  if (!value) return '—'
  const d = dayjs(value)
  return d.isValid() ? d.format(pattern) : '—'
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '—'
  const d = dayjs(value)
  return d.isValid() ? d.format('DD MMM YYYY, HH:mm') : '—'
}

export function toIsoDate(value?: string | Date | null): string | undefined {
  if (!value) return undefined
  const d = dayjs(value)
  return d.isValid() ? d.format('YYYY-MM-DD') : undefined
}

export function isOverdue(dueDate?: string | Date | null, status?: string): boolean {
  if (!dueDate) return false
  const normalized = (status || '').toUpperCase()
  if (normalized === 'COMPLETED' || normalized === 'CANCELLED' || normalized === 'DONE') {
    return false
  }
  const d = dayjs(dueDate)
  return d.isValid() && d.isBefore(dayjs(), 'day')
}
