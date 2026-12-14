export type StockRisk =
  | 'HEALTHY'
  | 'WARNING'
  | 'CRITICAL'
  | 'OUT_OF_STOCK'
  | 'NO_MOVEMENT'

export interface InventoryHealthSummary {
  total: number
  healthy: number
  warning: number
  critical: number
  out_of_stock: number
  no_movement: number
}

export interface InventoryStockoutItem {
  item_code: string
  item_name: string
  inventory_unit: string
  avg_daily_7: number
  avg_daily_30: number
  avg_daily_90: number

  repeat_customer_ratio: number

  sales_frequency: number
  repeat_customers: number
  avg_invoice_qty: number
  order_coverage: number | null

  days_since_last_sale: number | null

  on_hand: number
  committed: number
  incoming: number
  available_stock: number
  inventory_position: number

  sold_7: number
  sold_30: number
  sold_90: number

  customer_count: number
  invoice_count: number
  active_sales_days: number

  sales_velocity: number
  days_of_stock: number | null
  demand_trend: number | null

  stock_risk: StockRisk
  priority_score: number
  priority_rank: number
  // Replenishment policy
  safety_stock?: number | null
  reorder_point?: number | null
  target_stock?: number | null

  // Incoming validation
  eligible_incoming?: number | null

  // Sales order activity
  days_since_last_order?: number | null

  // Purchasing recommendation
  purchasing_action?: string | null
  has_demand: boolean

  potential_days_of_stock: number | null

  order_count: number
  active_order_days: number
  ordered_90: number
  avg_order_qty: number
  order_frequency: number
  sales_order_coverage: number | null

}

export interface InventoryHealthResponse {
  summary: InventoryHealthSummary
  stockout_watch: InventoryStockoutItem[]
}