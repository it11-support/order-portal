import { isRecord, unique } from '@/utils'

export const extractItemCodes = (items: unknown): string[] => {
  if (!Array.isArray(items)) return []

  return unique(
    items.flatMap((item: unknown): string[] => {
      if (!isRecord(item)) return []

      const product = item.product

      if (!isRecord(product)) return []

      return typeof product.itemCode === 'string'
        ? [product.itemCode]
        : []
    }),
  )
}