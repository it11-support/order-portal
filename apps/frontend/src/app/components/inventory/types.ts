import { InventoryHealthSummary, InventoryStockoutItem } from "@repo/shared"

export type InventoryHealthChartProps = {
  summary: InventoryHealthSummary
}

export type InventoryStockLevelChartProps = {
  item: InventoryStockoutItem
}

export type StockoutForecastProps = {
  items: InventoryStockoutItem[]
}

export type StockoutItemProps = {
  item: InventoryStockoutItem
  expanded: boolean
  onToggle: () => void
}

export type StockoutItemDetailProps = {
  item: InventoryStockoutItem
}

export type MetricProps = {
  label: string
  value: number | string | null | undefined
  unit?: string
}

export type StockProjectionChartProps = {
  item: InventoryStockoutItem
}

export type CustomerMetricsProps = {
  item: InventoryStockoutItem
}

export type MetricCardProps = {
  label: string
  value: string | number
  description?: string
  valueClassName?: string
}

export type ReplenishmentMetricsProps = {
  item: InventoryStockoutItem
}


export type SalesMetricsProps = {
  item: InventoryStockoutItem
}