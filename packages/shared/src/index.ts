export interface Category {
  id: number
  code: string
  name: string
  icon?: string
  sortOrder: number
  isActive: boolean
  createdAt: Date | string
  updatedAt: Date | string
}
export interface OrderInvoice {
  docEntry: number
  docNum: number
  docDate: string
  docStatus: 'O' | 'C'
  canceled: 'Y' | 'N' | 'C'
  docTotal: number
}

export interface SapInvoice {
  docEntry: number
  docNum: number
  docDate: string
  docTotal: number | null
  docStatus: string
  canceled: string

  items?: SapInvoiceItem[]
}

export interface SapInvoiceItem {
  docEntry: number
  docNum: number
  lineNum: number

  itemCode: string | null
  itemName: string

  qty: number
  unit: string | null

  /** Harga satuan sebelum diskon */
  price: number | null

  /** Harga satuan setelah diskon */
  netPrice: number | null

  /** Harga satuan termasuk PPN */
  priceAfterVat: number | null

  /** Persentase diskon item */
  discountApplied: number | null

  /** Subtotal setelah diskon, sebelum PPN */
  lineTotal: number | null

  /** Informasi pajak asli SAP */
  vatGroup: string | null
  vatRate: number | null
  vatAmount: number | null
}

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

export type View =
  | 'login'
  | 'catalog'
  | 'category'
  | 'search'
  | 'cart'
  | 'orders'
  | 'order-detail'
  | 'customer-dashboard'
  | 'admin-orders'
  | 'admin-order-detail'
  | 'admin-customers'
  | 'admin-users'

export interface Product {
  id: number
  itemCode: string
  itemName: string
  foreignName?: string
  productGroupCode?: number
  productGroupName?: string
  productCategory: string
  isDistributor: boolean
  salesUnit?: string
  purchaseUnit?: string
  purchasePackSize?: number
  salesPackSize?: number
  salesPackUnit?: string
  launchDate?: Date | string
  lastInvoiceDate?: Date | string
  lastInvoicePrice?: number | null
  discountApplied?: number | null
  isActive: boolean
  priceIncreased?: boolean
  priceDifference?: number | null
  priceIncreasePercent?: number | null
  currentPrice?: number | null
  /** Effective net price for the viewing customer. Null when no price is set. */
  price?: number | null
  currency?: string | null
  /** actual = this customer's last invoice price, pricelist = never bought it yet. */
  priceSource?: 'actual' | 'pricelist' | null
  createdAt: Date | string
  updatedAt: Date | string
  vatGroup?: string
  vatRate?: string
  isFavorite?: boolean
}

/** One item whose price rose after the customer last saw it. */
export interface PriceChange {
  itemCode: string
  itemName: string
  oldPrice: number
  newPrice: number
  changePct: number
  currency: string | null
}

export interface CartItem {
  product: Product
  qty?: number
  /** Price the customer accepted when the item was added. */
  acceptedPrice?: number | null
  /** Unit price recorded on a submitted order line, snapshotted server-side. */
  price?: number | null
  discountApplied?: number | null
  currency?: string | null
  lineTotal?: number | null
  priceSource?: 'actual' | 'pricelist' | null
  discountOverride?: number
}

/**
 * How a request stands in the system.
 *
 * Once a portal order is a document, the document decides whether it is still
 * open, already closed or canceled. The portal mirrors that instead of guessing.
 */
export interface SapLink {
  companyId: string | null
  docEntry: number
  docNum: number | null
  docStatus: 'open' | 'closed' | 'unknown'
  status: 'open' | 'closed' | 'canceled' | 'unknown'
  canceled: boolean
  syncedAt: string | null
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
}

export interface AppUser {
  id: string
  email: string
  name: string
  company: string
  cardCode?: string
  role: 'customer' | 'admin' | 'sales_admin'
  isActive: boolean
}

export * from './auth/index.js'
export * from './customer/index.js'
export * from './user/index.js'
export * from './pagination/index.js'
export * from './common/index.js'
export * from './constants/index.js'
export * from './inventory-watch/index.js'
