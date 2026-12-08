import { RefreshCw } from 'lucide-react'
import { Loader } from '@components'
import InventoryHealthChart from './InventoryHealthChart'
import StockoutForecast from './StockoutForecast'
import { useInventoryHealth } from './hooks'

const InventoryOverview = () => {
  const { data, error, isLoading, isValidating, mutate } = useInventoryHealth()

  if (isLoading && !data) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-white p-4 text-center">
        <p className="text-sm text-muted-foreground">
          {error ? 'Gagal memuat data inventory' : 'Data inventory belum tersedia'}
        </p>

        <button
          type="button"
          onClick={() => void mutate()}
          disabled={isValidating}
          className="mt-2 text-sm font-medium text-blue-600"
        >
          Coba lagi
        </button>
      </div>
    )
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Inventory Overview</h2>

          <p className="text-xs text-muted-foreground">Top {data.summary.total} Products</p>
        </div>

        <button
          type="button"
          onClick={() => void mutate()}
          disabled={isValidating}
          aria-label="Refresh inventory"
          className="rounded-lg border border-border p-2 hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw size={16} className={isValidating ? 'animate-spin' : ''} />
        </button>
      </div>

      {error && (
        <p className="text-xs text-amber-600">Gagal memperbarui data. Menampilkan data terakhir.</p>
      )}

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-1">
          <InventoryHealthChart summary={data.summary} />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <StockoutForecast items={data.stockout_watch} />
        </div>
      </div>
    </section>
  )
}

export default InventoryOverview
