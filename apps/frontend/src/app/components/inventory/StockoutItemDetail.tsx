import type { InventoryStockoutItem } from '@repo/shared'
import StockProjectionChart from './StockProjectionChart'
import SalesMetrics from './metrics/SalesMetrics'
import CustomerMetrics from './metrics/CustomerMetrics'
import ReplenishmentMetrics from './metrics/ReplenishmentMetrics'
import { RISK_CONFIG } from './riskConfig'
import { formatNumber, formatDays } from './utils'

type Props = {
  item: InventoryStockoutItem
}

const StockoutItemDetail = ({ item }: Props) => {
  const risk = RISK_CONFIG[item.stock_risk]

  return (
    <div className="min-w-0 space-y-4 rounded-lg border border-border bg-white p-3">
      <StockProjectionChart item={item} />

      {/* Key Metrics */}
      <div className="grid grid-cols-2 divide-x divide-border">
        <div className="min-w-0 pr-3">
          <p className="text-xs text-muted-foreground">Sales Velocity</p>

          <p className="mt-1 text-lg font-bold tabular-nums">{formatNumber(item.sales_velocity)}</p>

          <p className="text-xs text-muted-foreground">{item.inventory_unit}/hari</p>
        </div>

        <div className="min-w-0 pl-3">
          <p className="text-xs text-muted-foreground">Estimated Stockout</p>

          <p className={`mt-1 text-lg font-bold ${risk.text}`}>{formatDays(item.days_of_stock)}</p>

          <p className={`text-xs ${risk.text}`}>{risk.label}</p>
        </div>
      </div>

      <ReplenishmentMetrics item={item} />

      <SalesMetrics item={item} />

      <CustomerMetrics item={item} />
    </div>
  )
}

export default StockoutItemDetail
