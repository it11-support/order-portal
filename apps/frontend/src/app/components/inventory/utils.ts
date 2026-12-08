export const formatNumber = (value: number) =>
  value.toLocaleString('id-ID', {
    maximumFractionDigits: 2,
  })

export const formatMetric = (value: number | null) =>
  value !== null && Number.isFinite(value)
    ? formatNumber(value)
    : '—'

export const formatPercent = (value: number) =>
  `${formatNumber(value * 100)}%`

export const formatQty = (value: number, unit: string) =>
  `${formatNumber(value)} ${unit}`

export const formatDays = (value: number | null) =>
  value !== null && Number.isFinite(value)
    ? `${formatNumber(value)} hari`
    : '—'

export const clampPercent = (value: number) =>
  Math.min(Math.max(value, 0), 100)