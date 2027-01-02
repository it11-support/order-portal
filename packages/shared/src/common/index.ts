import { MetaData } from '../pagination'

export interface ApiResponse<T> {
  data: T[]
  suggestions?: T[]
  meta: MetaData
}

/** Notification kinds the portal produces. */
export type NotificationType =
  'new_order' | 'new_quote' | 'status_update' | 'price_increase'

/** Where a staff account's customers come from. */
export interface SalesPersonOption {
  slpCode: number
  slpName: string | null
}

/**
 * Where a notification should take the viewer.
 *
 * Orders and inquiries have separate pages, so the target depends on the
 * request's kind. Rows written before the split have no kind and fall back to
 * the orders list, which is where they were reachable from originally.
 *
 * Returns null when there is nothing to open, which is the case for price
 * changes: those point at a product, not a request.
 */
export const notificationTarget = (
  type: string,
  relatedId: string | number | null | undefined,
  kind: string | null | undefined,
  isCustomer: boolean,
): string | null => {
  if (relatedId == null || relatedId === '') {
    return null
  }

  const id = encodeURIComponent(String(relatedId))

  // Inquiry — semua role menggunakan route yang sama
  if (
    kind === 'inquiry' ||
    type === 'inquiry_created' ||
    type === 'inquiry_responded'
  ) {
    return `/inquiries/${id}`
  }

  // Pertahankan logic order existing di bawah ini
  return isCustomer
    ? `/orders/${id}`
    : `/admin/orders/${id}`
}

export type OrderChannel = 'portal' | 'saleshub'
