import { TrendingUp, TrendingDown, Minus, Truck, ChevronDown } from 'lucide-react'
import type { InventoryStockoutItem } from '@repo/shared'
import StockoutItemDetail from './StockoutItemDetail'
import { RISK_CONFIG } from './riskConfig'
import { formatNumber } from './utils'

type Props = {
  item: InventoryStockoutItem
  expanded: boolean
  onToggle: () => void
}

const StockoutItem = ({ item, expanded, onToggle }: Props) => {
  const risk = RISK_CONFIG[item.stock_risk]
  const isOutOfStock = item.stock_risk === 'OUT_OF_STOCK'

  const days = item.days_of_stock

  const demandChange = item.demand_trend !== null ? (item.demand_trend - 1) * 100 : null

  const progress = days !== null ? Math.min(Math.max((days / 7) * 100, 0), 100) : 0

  const TrendIcon =
    demandChange === null || demandChange === 0
      ? Minus
      : demandChange > 0
        ? TrendingUp
        : TrendingDown

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={`block w-full space-y-3 p-4 text-left transition-colors hover:bg-slate-50 ${
          expanded ? 'bg-slate-50' : ''
        }`}
      >
        {/* Product & Forecast */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span>{item.item_code}</span>
            </div>

            <h4 className="mt-1 text-sm font-medium leading-snug">{item.item_name}</h4>
          </div>

          <div className="shrink-0 text-right">
            <p className={`text-lg font-bold tabular-nums ${risk.text}`}>
              {days !== null ? `${days.toFixed(1)} hari` : '—'}
            </p>

            <p className={`text-xs font-medium ${risk.text}`}>{risk.label}</p>
          </div>

          <ChevronDown
            size={16}
            className={`mt-1 shrink-0 text-muted-foreground transition-transform ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </div>

        {/* Stock Coverage */}
        <div
          className={`h-1.5 overflow-hidden rounded-full ${
            isOutOfStock ? 'bg-red-100' : 'bg-slate-100'
          }`}
        >
          <div
            className={`h-full rounded-full transition-all ${risk.bar}`}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Product Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="text-xs text-muted-foreground">Available</p>

            <p
              className={`mt-1 text-sm font-semibold tabular-nums ${isOutOfStock ? risk.text : ''}`}
            >
              {formatNumber(item.available_stock)}{' '}
              <span className="text-xs font-normal">{item.inventory_unit}</span>
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Customers</p>

            <p className="mt-1 text-sm font-semibold tabular-nums">
              {formatNumber(item.customer_count)}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">Demand Trend</p>

            <div
              className={`mt-1 flex items-center gap-1 text-sm font-semibold tabular-nums ${
                demandChange === null || demandChange === 0
                  ? 'text-slate-500'
                  : demandChange > 0
                    ? 'text-emerald-600'
                    : 'text-red-500'
              }`}
            >
              <TrendIcon size={14} />

              {demandChange !== null
                ? `${demandChange > 0 ? '+' : ''}${demandChange.toFixed(1)}%`
                : '—'}
            </div>
          </div>
        </div>

        {/* Incoming Stock */}
        <div
          className={`flex items-center gap-2 text-xs ${
            item.incoming > 0
              ? 'text-muted-foreground'
              : isOutOfStock
                ? 'text-red-600'
                : 'text-amber-600'
          }`}
        >
          <Truck size={14} className="shrink-0" />

          {item.incoming > 0 ? (
            <span>
              Incoming:{' '}
              <span className="font-medium">
                {formatNumber(item.incoming)} {item.inventory_unit}
              </span>
            </span>
          ) : (
            <span>Belum ada incoming stock</span>
          )}
        </div>
      </button>

      {/* Expanded Detail */}
      {expanded && (
        <div className="bg-slate-50 px-4 pb-4">
          <StockoutItemDetail item={item} />
        </div>
      )}
    </div>
  )
}

export default StockoutItem
