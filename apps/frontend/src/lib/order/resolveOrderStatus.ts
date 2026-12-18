import type { Order, OrderStatus } from '@repo/shared'

type OrderStatusInput =
  Pick<Order, 'status'> &
  Partial<Pick<Order, 'sap' | 'invoices'>>

export const resolveOrderStatus = ({
  status,
  sap,
  invoices = [],
}: OrderStatusInput): OrderStatus => {
  if (
    status === 'cancelled' ||
    sap?.canceled ||
    sap?.status === 'canceled'
  ) {
    return 'cancelled'
  }

  if (status === 'draft') {
    return 'draft'
  }

  const hasInvoice = invoices.some(
    (invoice) => invoice.canceled === 'N',
  )

  if (hasInvoice) {
    return 'invoiced'
  }

  const hasSalesOrder =
    sap?.docEntry != null || sap?.docNum != null

  if (hasSalesOrder) {
    return 'processing'
  }

  return 'pending'
}