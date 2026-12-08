import { AlertTriangle } from 'lucide-react'
import type { InventoryStockoutItem } from '@repo/shared'
import { RISK_CONFIG } from '../riskConfig'
import { formatQty, formatDays, formatPercent, clampPercent } from '../utils'
import MetricCard from './MetricCard'

type Props = {
  item: InventoryStockoutItem
}

const ReplenishmentMetrics = ({ item }: Props) => {
  const risk = RISK_CONFIG[item.stock_risk]

  const incomingCoverage = item.sales_velocity > 0 ? item.incoming / item.sales_velocity : null

  const potentialCoverage =
    item.sales_velocity > 0 ? Math.max(item.inventory_position, 0) / item.sales_velocity : null

  const commitmentRatio = item.on_hand > 0 ? item.committed / item.on_hand : null

  const isOutOfStock = item.stock_risk === 'OUT_OF_STOCK'

  const qty = (value: number) => formatQty(value, item.inventory_unit)

  const incomingMessage =
    item.incoming <= 0
      ? 'Belum ada incoming stock.'
      : item.inventory_position <= 0
        ? 'Incoming stock belum mencukupi kekurangan stok.'
        : isOutOfStock
          ? 'Stok tersedia sudah habis. Percepat kedatangan incoming stock.'
          : 'Pastikan incoming stock tiba sebelum stok habis.'

  return (
    <section className="space-y-3 border-t border-border pt-3">
      <h5 className="text-xs font-semibold">Inventory & Replenishment</h5>

      <div className="grid grid-cols-2 gap-2">
        <MetricCard label="On Hand" value={qty(item.on_hand)} />

        <MetricCard label="Committed" value={qty(item.committed)} />

        <MetricCard
          label="Available"
          value={qty(item.available_stock)}
          valueClassName={risk.text}
        />

        <MetricCard
          label="Incoming"
          value={qty(item.incoming)}
          valueClassName={item.incoming > 0 ? 'text-blue-600' : 'text-muted-foreground'}
        />

        <MetricCard label="Inventory Position" value={qty(item.inventory_position)} />

        <MetricCard label="Incoming Coverage" value={formatDays(incomingCoverage)} />

        <MetricCard
          label="Current Coverage"
          value={formatDays(item.days_of_stock)}
          valueClassName={risk.text}
        />

        <MetricCard
          label="Potential Coverage"
          value={formatDays(potentialCoverage)}
          valueClassName="text-blue-600"
        />
      </div>

      {commitmentRatio !== null && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Stock Commitment</span>

            <span className="font-semibold tabular-nums">{formatPercent(commitmentRatio)}</span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                commitmentRatio >= 1 ? 'bg-red-500' : 'bg-orange-500'
              }`}
              style={{
                width: `${clampPercent(commitmentRatio * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      <div className={`flex items-start gap-2 rounded-lg p-2.5 text-xs ${risk.bg} ${risk.text}`}>
        <AlertTriangle size={14} className="mt-0.5 shrink-0" />

        <span>{incomingMessage}</span>
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Potential coverage mengasumsikan seluruh incoming diterima. Waktu kedatangan barang belum
        diperhitungkan.
      </p>
    </section>
  )
}

export default ReplenishmentMetrics
