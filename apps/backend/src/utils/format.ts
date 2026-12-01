export const formatPrice = (
  value: number,
  currency: string | null = 'IDR',
): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: currency || 'IDR',
    maximumFractionDigits: 2,
  }).format(value)