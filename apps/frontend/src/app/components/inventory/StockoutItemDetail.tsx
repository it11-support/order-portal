import type { InventoryStockoutItem } from '@repo/shared'
import InventoryStockLevelChart from './InventoryStockLevelChart'
import { formatNumber } from './utils'

type Props = {
  item: InventoryStockoutItem
}

type MetricProps = {
  label: string
  value: number | string | null | undefined
  unit?: string
}

const Metric = ({ label, value, unit }: MetricProps) => (
  <div className="min-w-0">
    <p className="text-xs text-muted-foreground">{label}</p>

    <p className="mt-1 text-sm font-semibold tabular-nums">
      {value == null ? '—' : typeof value === 'number' ? formatNumber(value) : value}

      {value != null && unit && (
        <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
      )}
    </p>
  </div>
)

const StockoutItemDetail = ({ item }: Props) => {
  const unit = item.inventory_unit

  const lastOrder =
    item.days_since_last_order == null
      ? null
      : item.days_since_last_order === 0
        ? 'Hari ini'
        : `${item.days_since_last_order} hari lalu`

  return (
    <div className="min-w-0 space-y-4 rounded-lg border border-border bg-white p-3">
      <InventoryStockLevelChart item={item} />

      {/* Replenishment Policy */}
      <div className="grid grid-cols-3 gap-3 border-t border-border pt-3">
        <Metric label="Safety Stock" value={item.safety_stock} unit={unit} />

        <Metric label="Reorder Point" value={item.reorder_point} unit={unit} />

        <Metric label="Target Stock" value={item.target_stock} unit={unit} />
      </div>

      {/* Demand Activity */}
      <div className="grid grid-cols-3 gap-3 border-t border-border pt-3">
        <Metric label="Daily Demand" value={item.sales_velocity} unit={`${unit}/hari`} />

        <Metric label="Last SO" value={lastOrder} />

        <Metric label="Customers" value={item.customer_count} />
      </div>
    </div>
  )
}

export default StockoutItemDetail
