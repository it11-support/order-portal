export const BUSINESS_TIME_ZONE = 'Asia/Makassar'

type DateInput = Date | string | null | undefined

const parseDate = (value: DateInput): Date | null => {
  if (!value) return null

  const date = typeof value === 'string' ? new Date(value) : value

  return Number.isNaN(date.getTime()) ? null : date
}

export const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const businessDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const formatBusinessDate = (date: Date): string => {
  const parts = businessDateFormatter.formatToParts(date)

  const year = parts.find((p) => p.type === 'year')?.value
  const month = parts.find((p) => p.type === 'month')?.value
  const day = parts.find((p) => p.type === 'day')?.value

  return `${year}-${month}-${day}`
}

export const formatCompactDate = (date: Date): string =>
  formatBusinessDate(date).replace(/-/g, '')

export const formatDatePrefix = (date: Date): string =>
  formatCompactDate(date).slice(2)

export const formatDisplayDate = (
  value: DateInput,
  options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  },
): string | null => {
  const date = parseDate(value)

  if (!date) return null

  return new Intl.DateTimeFormat('id-ID', {
    timeZone: BUSINESS_TIME_ZONE,
    ...options,
  }).format(date)
}

export const formatTime = (value: DateInput): string | null =>
  formatDisplayDate(value, {
    hour: '2-digit',
    minute: '2-digit',
  })

export const formatDisplayDateTime = (
  value: DateInput,
): string | null => {
  const date = formatDisplayDate(value)
  const time = formatTime(value)

  return date && time ? `${date} · ${time}` : null
}

export const formatDateMedium = (
  value?: Date | string | null,
): string | null => {
  if (!value) return null

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return null

  return date.toLocaleDateString('id-ID', {
    dateStyle: 'medium',
  })
}