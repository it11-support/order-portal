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

  if (sap?.status === 'closed') {
    return 'processing'
  }

  if (sap?.status === 'open') {
    return 'pending'
  }

  // Status invoiced tanpa invoice valid.
  if (status === 'invoiced') {
    return sap ? 'processing' : 'pending'
  }

  return status
}