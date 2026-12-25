import { Product, SapLink } from ".."
import { CartItem } from "../cart"
import { SapInvoice } from "../invoice"

export type OrderStatus =
  | 'draft'
  | 'pending'
  | 'processing'
  | 'invoiced'
  | 'cancelled'

export const ORDER_FLOW: Record<OrderStatus, OrderStatus[]> = {
  draft: ['pending', 'cancelled'],
  pending: ['processing', 'cancelled'],
  processing: ['invoiced', 'cancelled'],
  invoiced: [],
  cancelled: [],
}

export interface Order {
  salesNotes?: string
  cardCode: string | null
  phone?: string
  salesName?: string
  id: string
  userId: string
  userName: string
  company: string
  items: CartItem[]
  status: OrderStatus
  /**
   * customer = raised by the customer, sales = raised by their sales person,
   * sap = imported from a SAP ORDR that already existed.
   */
  source?: 'customer' | 'sales' | 'sap'
  createdByName?: string | null
  /** actual | pricelist | mixed: the basis the line prices were resolved from. */
  priceBasis?: string | null
  sap?: SapLink | null
  createdAt: Date | string
  updatedAt: Date | string
  notes: string
  invoices: SapInvoice[]
  canReorder?: boolean
}

export type ReorderItem = {
  product: Product
  qty: number
}

export type UnavailableReorderItem = {
  itemCode: string
  itemName: string
  salesUnit: string | null
  qty: number
  reason: string
}

export type ReorderData = {
  orderId: string
  items: ReorderItem[]
  unavailableItems: UnavailableReorderItem[]
}

export type ReorderResponse = {
  data: ReorderData
}

export interface OrderInvoice {
  docEntry: number
  docNum: number
  docDate: string
  docStatus: 'O' | 'C'
  canceled: 'Y' | 'N' | 'C'
  docTotal: number
}