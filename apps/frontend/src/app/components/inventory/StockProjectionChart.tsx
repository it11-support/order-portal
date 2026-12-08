import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { InventoryStockoutItem } from '@repo/shared'
import { RISK_CONFIG } from './riskConfig'
import { formatNumber } from './utils'

type Props = {
  item: InventoryStockoutItem
}

const PROJECTION_DAYS = 7

const StockProjectionChart = ({ item }: Props) => {
  const risk = RISK_CONFIG[item.stock_risk]

  const data = Array.from({ length: PROJECTION_DAYS + 1 }, (_, day) => ({
    day: day === 0 ? 'Today' : `+${day}`,
    stock: Math.max(item.available_stock - item.sales_velocity * day, 0),
  }))

  return (
    <div className="min-w-0 space-y-2">
      <div>
        <h5 className="text-xs font-semibold">Stock Projection</h5>

        <p className="text-xs text-muted-foreground">
          Proyeksi stok 7 hari · {item.inventory_unit}
        </p>
      </div>

      <div className="h-44 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{
              top: 10,
              right: 10,
              left: 0,
              bottom: 0,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />

            <XAxis dataKey="day" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />

            <YAxis
              width={45}
              domain={[0, (dataMax: number) => Math.max(dataMax, 1)]}
              tick={{ fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) =>
                new Intl.NumberFormat('id-ID', {
                  notation: 'compact',
                }).format(value)
              }
            />

            <Tooltip
              formatter={(value) => [
                `${formatNumber(Number(value))} ${item.inventory_unit}`,
                'Available',
              ]}
              contentStyle={{
                fontSize: 12,
                borderRadius: 8,
              }}
            />

            <Area
              type="linear"
              dataKey="stock"
              stroke={risk.color}
              fill={risk.color}
              fillOpacity={0.1}
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Proyeksi berdasarkan sales velocity, tanpa incoming stock.
      </p>
    </div>
  )
}

export default StockProjectionChart
