import type { InventoryStockoutItem } from '@repo/shared'
import { formatNumber, formatMetric, formatPercent, formatQty, clampPercent } from '../utils'
import MetricCard from './MetricCard'

type Props = {
  item: InventoryStockoutItem
}

const CustomerMetrics = ({ item }: Props) => {
  const indicators = [
    {
      label: 'Repeat Customer Ratio',
      value: item.repeat_customer_ratio,
      color: 'bg-emerald-500',
    },
    {
      label: 'Sales Frequency',
      value: item.sales_frequency,
      color: 'bg-blue-500',
    },
  ]

  return (
    <section className="space-y-3 border-t border-border pt-3">
      <h5 className="text-xs font-semibold">Customer Impact</h5>

      <div className="grid grid-cols-2 gap-2">
        <MetricCard
          label="Customers"
          value={formatNumber(item.customer_count)}
          description="90 hari terakhir"
        />

        <MetricCard
          label="Repeat Customers"
          value={formatNumber(item.repeat_customers)}
          description={formatPercent(item.repeat_customer_ratio)}
        />

        <MetricCard label="Invoices" value={formatNumber(item.invoice_count)} />

        <MetricCard
          label="Avg. Invoice Qty"
          value={formatQty(item.avg_invoice_qty, item.inventory_unit)}
        />

        <MetricCard
          label="Order Coverage"
          value={formatMetric(item.order_coverage)}
          description="Estimasi invoice"
        />

        <MetricCard
          label="Last Sale"
          value={
            item.days_since_last_sale === 0 ? 'Hari ini' : `${item.days_since_last_sale} hari lalu`
          }
        />
      </div>

      <div className="space-y-3">
        {indicators.map((indicator) => (
          <div key={indicator.label} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">{indicator.label}</span>

              <span className="font-semibold tabular-nums">{formatPercent(indicator.value)}</span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${indicator.color}`}
                style={{
                  width: `${clampPercent(indicator.value * 100)}%`,
                }}
              />
            </div>
          </div>
        ))}

        <p className="text-xs text-muted-foreground">
          Terjual pada {item.active_sales_days} dari 90 hari terakhir.
        </p>
      </div>
    </section>
  )
}

export default CustomerMetrics
