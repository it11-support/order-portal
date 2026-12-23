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

  const addLine = (
    product: Product,
    qty = 1,
    discountOverride?: number,
  ) => {
    const itemCode = String(product.itemCode)

    setLines((previous) => {
      const exists = previous.some(
        (line) => String(line.product.itemCode) === itemCode,
      )

      if (!exists) {
        return [...previous, { product, qty, discountOverride }]
      }

      return previous.map((line) =>
        String(line.product.itemCode) === itemCode
          ? {
            ...line,
            product,
            qty,
            discountOverride: discountOverride ?? line.discountOverride,
          }
          : line,
      )
    })
  }

  const setLineQty = (itemCode: string, qty: number) => {
    const nextQty = Math.max(1, qty)

    setLines((previous) => {
      const exists = previous.some((line) => String(line.product.itemCode) === itemCode)

      if (exists) {
        return previous.map((line) =>
          String(line.product.itemCode) === itemCode
            ? { ...line, qty: nextQty }
            : line,
        )
      }

      const product = products.find((item) => String(item.itemCode) === itemCode)

      return product
        ? [...previous, { product, qty: nextQty }]
        : previous
    })
  }

  const removeLine = (itemCode: string) => {
    setLines((previous) =>
      previous.filter((line) => String(line.product.itemCode) !== itemCode),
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