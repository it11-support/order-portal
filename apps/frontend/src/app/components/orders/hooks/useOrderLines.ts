import { useMemo, useState } from 'react'
import type { Product } from '@repo/shared'
import type { OrderLine, Step } from './types'
import { getLineUnitPrice } from './pricing'

export const useOrderLines = (
  products: Product[],
  step: Step,
  setStep: (step: Step) => void,
) => {
  const [lines, setLines] = useState<OrderLine[]>([])

  const addLine = (product: Product, qty = 1, discountOverride?: number) => {
    const productId = String(product.id)

    setLines((previous) => {
      const exists = previous.some((line) => String(line.product.id) === productId)

      if (!exists) {
        return [...previous, { product, qty, discountOverride }]
      }

      return previous.map((line) =>
        String(line.product.id) === productId
          ? {
            ...line,
            product,
            qty: line.qty + qty,
            discountOverride: discountOverride ?? line.discountOverride,
          }
          : line,
      )
    })
  }

  const setLineQty = (productId: string, qty: number) => {
    const nextQty = Math.max(1, qty)

    setLines((previous) => {
      const exists = previous.some((line) => String(line.product.id) === productId)

      if (exists) {
        return previous.map((line) =>
          String(line.product.id) === productId
            ? { ...line, qty: nextQty }
            : line,
        )
      }

      const product = products.find((item) => String(item.id) === productId)

      return product
        ? [...previous, { product, qty: nextQty }]
        : previous
    })
  }

  const removeLine = (productId: string) => {
    setLines((previous) =>
      previous.filter((line) => String(line.product.id) !== productId),
    )

    if (step === 'confirm' && lines.length === 1) {
      setStep('product')
    }
  }

  const { total, totalQty } = useMemo(
    () =>
      lines.reduce(
        (result, line) => ({
          total: result.total + getLineUnitPrice(line) * line.qty,
          totalQty: result.totalQty + line.qty,
        }),
        { total: 0, totalQty: 0 },
      ),
    [lines],
  )

  return {
    lines,
    setLines,
    addLine,
    setLineQty,
    removeLine,
    total,
    totalQty,
  }
}