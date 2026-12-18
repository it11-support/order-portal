import type { OrderItemLine } from './types'

export const buildOrderItems = (
  lines: readonly OrderItemLine[],
) =>
  lines.map(({ product, qty, discountOverride }) => ({
    itemCode: product.itemCode,
    qty: qty ?? 1,
    ...(discountOverride !== undefined
      ? { discountApplied: discountOverride }
      : {}),
  }))