export type MoneyValue = number | string | null | undefined

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const currencyFormatters = new Map<string, Intl.NumberFormat>()

export const normalizeCurrency = (
  currency?: string | null,
): string => {
  const code = currency?.trim().toUpperCase()

  return !code || code === 'RP' || code === 'RP.'
    ? 'IDR'
    : code
}

export const formatMoney = (
  value: MoneyValue,
  currency: string | null = 'IDR',
  fallback = 'Harga belum tersedia',
): string => {
  if (value == null || String(value).trim() === '') {
    return fallback
  }

  const amount = Number(value)

  if (!Number.isFinite(amount)) {
    return fallback
  }

  const code = normalizeCurrency(currency)

  if (code === 'IDR') {
    return `Rp ${rupiahFormatter.format(amount)}`
  }

  try {
    let formatter = currencyFormatters.get(code)

    if (!formatter) {
      formatter = new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: code,
        maximumFractionDigits: 2,
      })

      currencyFormatters.set(code, formatter)
    }

    return formatter.format(amount)
  } catch {
    return fallback
  }
}

export const formatRupiah = (
  value: MoneyValue,
  fallback = 'Harga belum tersedia',
): string => formatMoney(value, 'IDR', fallback)