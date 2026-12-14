import type { InventoryStockoutItem } from '@repo/shared'

type Props = {
  item: InventoryStockoutItem
}

const format = (value: number) =>
  value.toLocaleString('id-ID', {
    maximumFractionDigits: 2,
  })

const InventoryStockLevelChart = ({ item }: Props) => {
  const available = item.available_stock
  const incoming = Math.max(0, item.incoming ?? 0)
  const velocity = Math.max(0, item.sales_velocity ?? 0)

  const potential = available + incoming

  const currentCoverage = velocity > 0 ? Math.max(0, available) / velocity : null

  const potentialCoverage = velocity > 0 ? Math.max(0, potential) / velocity : null

  const bars = [
    {
      label: 'Available Stock',
      value: available,
      color: 'bg-emerald-500',
    },
    {
      label: 'Incoming Stock',
      value: incoming,
      color: 'bg-blue-500',
    },
    {
      label: 'Potential Stock',
      value: potential,
      color: 'bg-violet-500',
    },
  ]


  const highest = Math.max(...bars.map((bar) => bar.value), 1)

  const magnitude = Math.pow(10, Math.floor(Math.log10(highest)))

  const maxValue = Math.ceil(highest / magnitude) * magnitude

  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue / 4) * index)

  const unit = item.inventory_unit

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h3 className="text-sm font-semibold">Inventory Stock Level</h3>

        <p className="text-xs text-muted-foreground">Stock availability & demand comparison</p>
      </div>

      {/* Bar Chart */}
      <div className="space-y-4">
        {bars.map((bar) => (
          <div key={bar.label} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{bar.label}</span>

              <span className="text-sm font-semibold tabular-nums">
                {format(bar.value)}
                <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
              </span>
            </div>

            <div className="h-5 overflow-hidden rounded bg-muted">
              <div
                className={`h-full rounded transition-all duration-500 ${bar.color}`}
                style={{
                  width: `${(Math.max(0, bar.value) / maxValue) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}

        {/* Axis */}
        <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
          {ticks.map((tick) => (
            <span key={tick}>{format(tick)}</span>
          ))}
        </div>
      </div>

      {/* Coverage Metrics */}
      <div className="grid grid-cols-3 gap-3 border-t pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Daily Demand</p>

          <p className="mt-1 text-xl font-semibold tabular-nums">{format(velocity)}</p>

          <p className="text-[10px] text-muted-foreground">{unit} / day</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Stock Coverage</p>

          <p className="mt-1 text-xl font-semibold tabular-nums">
            {currentCoverage !== null ? format(currentCoverage) : '—'}
          </p>

          <p className="text-[10px] text-muted-foreground">Days</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Potential Coverage</p>

          <p className="mt-1 text-xl font-semibold tabular-nums">
            {potentialCoverage !== null ? format(potentialCoverage) : '—'}
          </p>

          <p className="text-[10px] text-muted-foreground">Days</p>
        </div>
      </div>

      {incoming > 0 && (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Potential stock assumes all incoming stock is received.
        </p>
      )}

      {available < 0 && (
        <p className="text-xs text-red-600">
          Stock deficit: {format(Math.abs(available))} {unit}
        </p>
      )}
    </div>
  )
}

export default InventoryStockLevelChart
