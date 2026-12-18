import { OrderStatus, SapInvoice, SapLink } from '@repo/shared'

export type AdminOrder = {
  id: string
  status: OrderStatus
  company: string
  userName: string
  createdAt: string
  createdByName?: string | null
  source?: string
  invoices?: SapInvoice[]
  sap?: SapLink | null
  items: {
    qty?: number | null
  }[]
}

export type OrdersResponse = {
  data: AdminOrder[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
  stats: Record<string, number>
}
