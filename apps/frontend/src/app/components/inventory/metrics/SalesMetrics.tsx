import type { InventoryStockoutItem } from '@repo/shared'
import { formatNumber } from '../utils'
import MetricCard from './MetricCard'

type Props = {
  item: InventoryStockoutItem
}

const SalesMetrics = ({ item }: Props) => {
  const averages = [
    {
      label: '7D',
      value: item.avg_daily_7,
    },
    {
      label: '30D',
      value: item.avg_daily_30,
    },
    {
      label: '90D',
      value: item.avg_daily_90,
    },
  ]

  const maxAverage = Math.max(...averages.map((entry) => entry.value), 0)

  return (
    <section className="space-y-3 border-t border-border pt-3">
      <h5 className="text-xs font-semibold">Sales Performance</h5>

      <div className="grid grid-cols-3 gap-2">
        <MetricCard
          label="Sold 7D"
          value={formatNumber(item.sold_7)}
          description={item.inventory_unit}
        />

        <MetricCard
          label="Sold 30D"
          value={formatNumber(item.sold_30)}
          description={item.inventory_unit}
        />

        <MetricCard
          label="Sold 90D"
          value={formatNumber(item.sold_90)}
          description={item.inventory_unit}
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Average Daily Sales</p>

        {averages.map((entry) => (
          <div key={entry.label} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-xs text-muted-foreground">{entry.label}</span>

            <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-500 transition-all"
                style={{
                  width: `${maxAverage > 0 ? (entry.value / maxAverage) * 100 : 0}%`,
                }}
              />
            </div>

            <span className="w-16 shrink-0 text-right text-xs font-medium tabular-nums">
              {formatNumber(entry.value)}
            </span>
          </div>
        ))}

        <p className="text-right text-[11px] text-muted-foreground">{item.inventory_unit}/hari</p>
      </div>
    </section>
  )
}

export default SalesMetrics
