import { useState } from 'react'
import { Send, Loader2, MessageSquare } from 'lucide-react'

import type { Inquiry, RespondInquiryInput } from '@repo/shared'
import { formatRupiah } from '@/lib/formatCurrency'

type Props = {
  inquiry: Inquiry
  isSubmitting: boolean
  onSubmit: (payload: RespondInquiryInput) => Promise<void>
}

export const InquiryResponseForm = ({ inquiry, isSubmitting, onSubmit }: Props) => {
  const [salesNotes, setSalesNotes] = useState('')
  const [error, setError] = useState('')

  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      inquiry.items.map((item) => [
        item.id,
        item.offeredPrice != null ? String(item.offeredPrice) : '',
      ]),
    ),
  )

  const hasOfferedPrice = Object.values(prices).some((value) => value.trim() !== '')

  const canSubmit = Boolean(salesNotes.trim() || hasOfferedPrice) && !isSubmitting

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!canSubmit) return

    const items = inquiry.items
      .filter((item) => prices[item.id]?.trim() !== '')
      .map((item) => ({
        id: item.id,
        offeredPrice: Number(prices[item.id]),
      }))

    if (items.some((item) => !Number.isFinite(item.offeredPrice) || item.offeredPrice <= 0)) {
      setError('Harga penawaran harus lebih besar dari 0.')
      return
    }

    try {
      await onSubmit({
        salesNotes: salesNotes.trim() || null,
        items,
      })
    } catch (err) {
      const apiError = err as {
        response?: {
          data?: {
            message?: string
          }
        }
      }

      setError(apiError.response?.data?.message || 'Gagal mengirim respons. Silakan coba lagi.')
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-border bg-white p-4"
    >
      <div className="flex items-center gap-2">
        <MessageSquare size={18} className="text-accent" />

        <h3 className="text-sm font-semibold">Respons Inquiry</h3>
      </div>

      {inquiry.items.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground">Penawaran harga (opsional)</p>

          {inquiry.items.map((item) => (
            <div key={item.id} className="space-y-2 rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">{item.itemCode}</p>

              <p className="text-sm font-medium">{item.itemName}</p>

              {item.requestedPrice != null && (
                <p className="text-xs text-muted-foreground">
                  Harga diminta:{' '}
                  <span className="font-semibold text-foreground">
                    {formatRupiah(item.requestedPrice)}
                    {item.unit && ` / ${item.unit}`}
                  </span>
                </p>
              )}

              <div className="flex items-center overflow-hidden rounded-lg border border-border focus-within:border-accent">
                <span className="bg-secondary px-3 py-2.5 text-sm text-muted-foreground">Rp</span>

                <input
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  value={prices[item.id] ?? ''}
                  disabled={isSubmitting}
                  onChange={(event) =>
                    setPrices((prev) => ({
                      ...prev,
                      [item.id]: event.target.value,
                    }))
                  }
                  placeholder="Harga penawaran"
                  className="w-full min-w-0 bg-transparent px-3 py-2.5 text-sm outline-none"
                />

                {item.unit && (
                  <span className="shrink-0 px-3 text-xs text-muted-foreground">/ {item.unit}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div>
        <label htmlFor="salesNotes" className="mb-1.5 block text-xs font-medium">
          Catatan respons
        </label>

        <textarea
          id="salesNotes"
          value={salesNotes}
          maxLength={2000}
          rows={4}
          disabled={isSubmitting}
          onChange={(event) => setSalesNotes(event.target.value)}
          placeholder="Berikan informasi atau tanggapan kepada pelanggan..."
          className="w-full resize-y rounded-lg border border-border bg-transparent p-3 text-sm outline-none focus:border-accent"
        />

        <p className="mt-1 text-right text-[11px] text-muted-foreground">
          {salesNotes.length}/2000
        </p>
      </div>

      <div className="rounded-lg bg-secondary/60 p-3 text-xs leading-relaxed text-muted-foreground">
        Pelanggan akan menerima notifikasi setelah respons dikirim. Penawaran ini tidak otomatis
        mengubah harga pada katalog atau membuat pesanan.
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}

        {isSubmitting ? 'Mengirim...' : 'Kirim Respons'}
      </button>
    </form>
  )
}
