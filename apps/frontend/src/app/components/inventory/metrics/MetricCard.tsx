import { MetricCardProps } from "../types"


const MetricCard = ({ label, value, description, valueClassName = '' }: MetricCardProps) => (
  <div className="min-w-0 rounded-lg bg-slate-50 p-2.5">
    <p className="text-xs text-muted-foreground">{label}</p>

    <p className={`mt-1 wrap-break-word text-base font-semibold tabular-nums ${valueClassName}`}>
      {value}
    </p>

    {description && <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p>}
  </div>
)

export default MetricCard
