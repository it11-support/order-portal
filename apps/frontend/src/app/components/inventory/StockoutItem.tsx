import { TrendingUp, TrendingDown, Minus, ChevronDown } from 'lucide-react'
import type { InventoryStockoutItem } from '@repo/shared'
import StockoutItemDetail from './StockoutItemDetail'
import { formatNumber } from './utils'

type Props = {
  item: InventoryStockoutItem
  expanded: boolean
  onToggle: () => void
}

const RISK_BADGES: Record<string, { label: string; className: string }> = {
  OUT_OF_STOCK: {
    label: 'Out of Stock',
    className: 'bg-red-100 text-red-700',
  },
  CRITICAL: {
    label: 'Critical',
    className: 'bg-red-50 text-red-600',
  },
  WARNING: {
    label: 'Warning',
    className: 'bg-amber-50 text-amber-700',
  },
  HEALTHY: {
    label: 'Healthy',
    className: 'bg-emerald-50 text-emerald-700',
  },
  NO_MOVEMENT: {
    label: 'No Movement',
    className: 'bg-slate-100 text-slate-600',
  },
}

const StockoutItem = ({ item, expanded, onToggle }: Props) => {
  const badge = RISK_BADGES[item.stock_risk.toUpperCase()] ?? {
    label: 'Unknown',
    className: 'bg-slate-100 text-slate-600',
  }

  const demandChange = item.demand_trend !== null ? (item.demand_trend - 1) * 100 : null

  const TrendIcon =
    demandChange === null || demandChange === 0
      ? Minus
      : demandChange > 0
        ? TrendingUp
        : TrendingDown

  const trendColor =
    demandChange === null || demandChange === 0
      ? 'text-slate-500'
      : demandChange > 0
        ? 'text-emerald-600'
        : 'text-red-500'

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={`block w-full space-y-3 p-4 text-left
          transition-colors hover:bg-slate-50
          ${expanded ? 'bg-slate-50' : ''}`}
      >
        {/* Product Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-muted-foreground">{item.item_code}</p>

              <span
                className={`inline-flex items-center gap-1
                  rounded-full px-2 py-0.5
                  text-[10px] font-medium
                  ${badge.className}`}
              >
                <span className="size-1.5 rounded-full bg-current" />

                {badge.label}
              </span>
            </div>

            <h4 className="mt-1.5 text-sm font-medium leading-snug">{item.item_name}</h4>
          </div>

          {/* Stock Coverage */}
          <div className="shrink-0 text-right">
            <p className="text-xs text-muted-foreground">Stock Coverage</p>

            <p className="mt-0.5 text-sm font-semibold tabular-nums">
              {item.days_of_stock !== null ? `${item.days_of_stock.toFixed(1)} hari` : '—'}
            </p>
          </div>

          <ChevronDown
            size={16}
            className={`mt-1 shrink-0 text-muted-foreground
              transition-transform
              ${expanded ? 'rotate-180' : ''}`}
          />
        </div>

        {/* Stock Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="text-xs text-muted-foreground">Available</p>

            <p className="mt-1 text-sm font-semibold tabular-nums">
              {formatNumber(item.available_stock)}{' '}
              <span className="text-xs font-normal">{item.inventory_unit}</span>
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Incoming</p>

            <p className="mt-1 text-sm font-semibold tabular-nums text-blue-600">
              {formatNumber(item.incoming)}{' '}
              <span className="text-xs font-normal">{item.inventory_unit}</span>
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Demand Trend</p>

            <div
              className={`mt-1 flex items-center gap-1
                text-sm font-semibold tabular-nums
                ${trendColor}`}
            >
              <TrendIcon size={14} />

              {demandChange !== null
                ? `${demandChange > 0 ? '+' : ''}${demandChange.toFixed(1)}%`
                : '—'}
            </div>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="bg-slate-50 px-4 pb-4">
          <StockoutItemDetail item={item} />
        </div>
      )}
    </div>
  )
}

export default StockoutItem
