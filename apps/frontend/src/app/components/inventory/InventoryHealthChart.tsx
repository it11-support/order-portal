import type { InventoryHealthSummary } from '@repo/shared'

type Props = {
  summary: InventoryHealthSummary
}

const SEGMENTS = [
  { key: 'healthy', label: 'Healthy', color: '#16a34a' },
  { key: 'warning', label: 'Warning', color: '#eab308' },
  { key: 'critical', label: 'Critical', color: '#f97316' },
  { key: 'out_of_stock', label: 'Out of Stock', color: '#dc2626' },
  { key: 'no_movement', label: 'No Movement', color: '#94a3b8' },
] as const

const InventoryHealthChart = ({ summary }: Props) => {
  const total = summary.total

  const percentage = (value: number) =>
    total > 0 ? (value / total) * 100 : 0

  const healthyPercentage = percentage(summary.healthy)

  const availabilityPercentage = percentage(
    total - summary.out_of_stock,
  )

  const riskPercentage = percentage(
    summary.warning + summary.critical,
  )

  const segments = SEGMENTS.map((segment, index) => ({
    ...segment,
    value: summary[segment.key],
    percentage: percentage(summary[segment.key]),
    offset: SEGMENTS.slice(0, index).reduce(
      (sum, previous) => sum + percentage(summary[previous.key]),
      0,
    ),
  }))

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      {/* Header */}
      <div>
        <h3 className="text-sm font-semibold">
          Inventory Health
        </h3>

        <p className="text-xs text-muted-foreground">
          {total} produk prioritas
        </p>
      </div>

      {/* Donut Chart */}
      <div className="flex justify-center">
        <svg
          viewBox="0 0 160 160"
          className="h-44 w-44"
          role="img"
          aria-label={`Inventory health ${healthyPercentage.toFixed(1)} persen`}
        >
          <circle
            cx="80"
            cy="80"
            r="64"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="18"
          />

          {segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <circle
                key={segment.key}
                cx="80"
                cy="80"
                r="64"
                fill="none"
                stroke={segment.color}
                strokeWidth="18"
                pathLength="100"
                strokeDasharray={`${segment.percentage} ${100 - segment.percentage}`}
                strokeDashoffset={-segment.offset}
                transform="rotate(-90 80 80)"
              >
                <title>
                  {segment.label}: {segment.value} produk
                </title>
              </circle>
            ))}

          <text
            x="80"
            y="78"
            textAnchor="middle"
            className="fill-slate-900 text-[28px] font-bold"
          >
            {healthyPercentage.toFixed(0)}%
          </text>

          <text
            x="80"
            y="96"
            textAnchor="middle"
            className="fill-slate-500 text-[11px]"
          >
            Healthy
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="space-y-2">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className="flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: segment.color }}
              />

              <span className="text-xs text-muted-foreground">
                {segment.label}
              </span>
            </div>

            <span className="text-sm font-semibold tabular-nums">
              {segment.value}
            </span>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 divide-x divide-border border-t border-border pt-4">
        <div className="pr-3">
          <p className="text-xs text-muted-foreground">
            Stock Availability
          </p>

          <p className="mt-1 text-xl font-bold text-green-600">
            {availabilityPercentage.toFixed(0)}%
          </p>
        </div>

        <div className="pl-3">
          <p className="text-xs text-muted-foreground">
            Stockout Risk
          </p>

          <p className="mt-1 text-xl font-bold text-amber-600">
            {riskPercentage.toFixed(0)}%
          </p>
        </div>
      </div>
    </div>
  )
}

export default InventoryHealthChart