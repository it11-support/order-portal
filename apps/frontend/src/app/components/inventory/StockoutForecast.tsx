import { useState } from 'react'
import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react'
import type { InventoryStockoutItem } from '@repo/shared'
import StockoutItem from './StockoutItem'

type Props = {
  items: InventoryStockoutItem[]
}

const INITIAL_LIMIT = 5

const StockoutForecast = ({ items }: Props) => {
  const [expanded, setExpanded] = useState(false)
  const [selectedItemCode, setSelectedItemCode] = useState<string | null>(null)

  const toggleItem = (itemCode: string) => {
    setSelectedItemCode((prev) => (prev === itemCode ? null : itemCode))
  }

  const visibleItems = expanded ? items : items.slice(0, INITIAL_LIMIT)

  return (
    <div className="rounded-xl border border-border bg-white">
      {/* Header */}
      <div className="border-b border-border p-4">
        <h3 className="text-sm font-semibold">
          Inventory Risk
        </h3>

        <p className="mt-1 text-xs text-muted-foreground">
          {items.length} produk dengan cakupan stok rendah
        </p>
      </div>

      {/* Product List */}
      {items.length > 0 ? (
        <div className="divide-y divide-border">
          {visibleItems.map((item) => (
            <StockoutItem
              key={item.item_code}
              item={item}
              expanded={selectedItemCode === item.item_code}
              onToggle={() => toggleItem(item.item_code)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 px-4 py-10">
          <ShieldCheck size={32} className="text-green-500" />

          <p className="text-sm font-medium">
            Tidak ada produk dengan cakupan stok rendah
          </p>

          <p className="text-center text-xs text-muted-foreground">
            Tidak ada produk prioritas yang memenuhi kriteria
            cakupan stok rendah.
          </p>
        </div>
      )}

      {/* Expand / Collapse */}
      {items.length > INITIAL_LIMIT && (
        <div className="border-t border-border p-3">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
          >
            {expanded ? (
              <>
                Tampilkan lebih sedikit
                <ChevronUp size={16} />
              </>
            ) : (
              <>
                Lihat semua {items.length} produk
                <ChevronDown size={16} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}

export default StockoutForecast