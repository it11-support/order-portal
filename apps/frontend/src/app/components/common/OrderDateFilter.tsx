import { useState } from 'react'
import { CalendarDays, RefreshCw } from 'lucide-react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'

type OrderDateFilterProps = {
  onApply: (from: Date | null, to: Date | null) => void
}

const OrderDateFilter = ({ onApply }: OrderDateFilterProps) => {
  const [dateFrom, setDateFrom] = useState<Date | null>(null)
  const [dateTo, setDateTo] = useState<Date | null>(null)

  const handleDateFrom = (date: Date | null) => {
    setDateFrom(date)
    onApply(date, dateTo)
  }

  const handleDateTo = (date: Date | null) => {
    setDateTo(date)
    onApply(dateFrom, date)
  }

  const reset = () => {
    setDateFrom(null)
    setDateTo(null)
    onApply(null, null)
  }

  const fieldClass =
    'h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-accent'

  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays size={16} className="text-muted-foreground" />
          <span className="text-xs font-semibold">Filter tanggal</span>
        </div>

        {(dateFrom || dateTo) && (
          <button
            type="button"
            onClick={reset}
            className="text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <RefreshCw size={14} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="min-w-0">
          <label className="mb-1 block text-xs text-muted-foreground">Dari tanggal</label>

          <DatePicker
            selected={dateFrom}
            onChange={handleDateFrom}
            selectsStart
            startDate={dateFrom}
            endDate={dateTo}
            maxDate={dateTo ?? new Date()}
            dateFormat="dd/MM/yyyy"
            placeholderText="Semua tanggal"
            className={fieldClass}
            wrapperClassName="!block !w-full !min-w-0"
          />
        </div>

        <div className="min-w-0">
          <label className="mb-1 block text-xs text-muted-foreground">Sampai tanggal</label>

          <DatePicker
            selected={dateTo}
            onChange={handleDateTo}
            selectsEnd
            startDate={dateFrom}
            endDate={dateTo}
            minDate={dateFrom ?? undefined}
            maxDate={new Date()}
            dateFormat="dd/MM/yyyy"
            placeholderText="Semua tanggal"
            className={fieldClass}
            wrapperClassName="!block !w-full !min-w-0"
          />
        </div>
      </div>
    </div>
  )
}

export default OrderDateFilter
