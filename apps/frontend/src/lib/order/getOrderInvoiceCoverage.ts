import type { Order } from '@repo/shared'

type OrderItem = Order['items'][number]

type OrderInvoiceInput = Pick<Order, 'items' | 'invoices'>

export const getOrderInvoiceCoverage = ({
  items,
  invoices = [],
}: OrderInvoiceInput) => {
  const validInvoices = invoices.filter(
    (invoice) => invoice.canceled === 'N',
  )

  const hasInvoice = validInvoices.length > 0

  const hasCompleteDetails =
    hasInvoice &&
    validInvoices.every(
      (invoice) => (invoice.items?.length ?? 0) > 0,
    )

  if (!hasInvoice || !hasCompleteDetails) {
    return {
      validInvoices,
      hasInvoice,
      hasCompleteDetails,
      remainingItems: items,
      isFullyInvoiced: false,
    }
  }

  const invoicedQtyByItem = new Map<string, number>()

  for (const invoice of validInvoices) {
    for (const item of invoice.items ?? []) {
      if (!item.itemCode) continue

      const itemCode = String(item.itemCode)
      const qty = Number(item.qty ?? 0)

      if (!Number.isFinite(qty) || qty <= 0) continue

      invoicedQtyByItem.set(
        itemCode,
        (invoicedQtyByItem.get(itemCode) ?? 0) + qty,
      )
    }
  }

  const remainingItems: OrderItem[] = items.flatMap((item) => {
    const itemCode = String(item.product.itemCode)
    const orderedQty = Number(item.qty)

    const availableInvoicedQty =
      invoicedQtyByItem.get(itemCode) ?? 0

    const invoicedQty = Math.min(
      orderedQty,
      availableInvoicedQty,
    )

    const remainingQty = Math.max(
      0,
      orderedQty - invoicedQty,
    )

    invoicedQtyByItem.set(
      itemCode,
      availableInvoicedQty - invoicedQty,
    )

    if (remainingQty <= 0.000001) return []

    return [
      {
        ...item,
        qty: remainingQty,
        lineTotal:
          item.lineTotal != null && orderedQty > 0
            ? (item.lineTotal / orderedQty) * remainingQty
            : item.lineTotal,
      },
    ]
  })

  return {
    validInvoices,
    hasInvoice,
    hasCompleteDetails,
    remainingItems,
    isFullyInvoiced: remainingItems.length === 0,
  }
}