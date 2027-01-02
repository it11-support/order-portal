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
export interface SapLink {
  companyId: string | null
  docEntry: number
  docNum: number | null
  docStatus: 'open' | 'closed' | 'unknown'
  status: 'open' | 'closed' | 'canceled' | 'unknown'
  canceled: boolean
  syncedAt: string | null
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
export * from './cart/index.js'
export * from './category/index.js'
export * from './invoice/index.js'
export * from './order/index.js'
export * from './price/index.js'
export * from './product/index.js'
export * from './inquiry/index.js'
export * from './date/index.js'
export * from './catalog/index.js'