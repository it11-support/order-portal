import { AlertTriangle } from 'lucide-react'
import type { InventoryStockoutItem } from '@repo/shared'
import StockProjectionChart from './StockProjectionChart'

type Props = {
  item: InventoryStockoutItem
}

const formatNumber = (value: number) =>
  value.toLocaleString('id-ID', {
    maximumFractionDigits: 2,
  })

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between gap-3 text-xs">
    <span className="text-muted-foreground">{label}</span>

    <span className="font-medium tabular-nums">{value}</span>
  </div>
)

const StockoutItemDetail = ({ item }: Props) => {
  const qty = (value: number) => `${formatNumber(value)} ${item.inventory_unit}`

  const riskColor = item.stock_risk === 'CRITICAL' ? 'text-red-600' : 'text-amber-600'

  return (
    <div className="space-y-3 rounded-lg border border-border bg-white p-3">
      {/* Stock Projection Chart */}
      <StockProjectionChart item={item} />

      {/* Key Metrics */}
      <div className="grid grid-cols-2 divide-x divide-border">
        <div className="pr-3">
          <p className="text-xs text-muted-foreground">Sales Velocity</p>

          <p className="mt-1 text-lg font-bold tabular-nums">{formatNumber(item.sales_velocity)}</p>

          <p className="text-xs text-muted-foreground">{item.inventory_unit}/hari</p>
        </div>

        <div className="pl-3">
          <p className="text-xs text-muted-foreground">Estimated Stockout</p>

          <p className={`mt-1 text-lg font-bold ${riskColor}`}>
            {item.days_of_stock !== null ? `${formatNumber(item.days_of_stock)} hari` : '—'}
          </p>
        </div>
      </div>

      {/* Inventory */}
      <div className="space-y-2 border-t border-border pt-3">
        <DetailRow label="On Hand" value={qty(item.on_hand)} />

        <DetailRow label="Committed" value={qty(item.committed)} />

        <DetailRow label="On Order" value={qty(item.incoming)} />
      </div>

      {/* Incoming Warning */}
      <div className={`flex items-start gap-2 text-xs ${riskColor}`}>
        <AlertTriangle size={14} className="shrink-0" />

        <span>
          {item.incoming > 0
            ? 'Pastikan incoming stock tiba sebelum stok habis.'
            : 'Belum ada incoming stock.'}
        </span>
      </div>
    </div>
  )
}

export default StockoutItemDetail
