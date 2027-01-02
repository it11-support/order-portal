import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Search, X, Plus, RefreshCw, MessageSquare, Loader2 } from 'lucide-react'

import { Shell } from '@layouts'
import { useAuth } from '@/app/contexts/authHook'

import type { InquiryStatus } from '@repo/shared'
import { useInquiryList } from '../components/inquiry/hooks'
import { InquiryCard } from '../components/inquiry/InquiryCard'
import { InquiryDialog } from '../components/inquiry/InquiryDialog'

const STATUS_FILTERS: {
  value: InquiryStatus | ''
  label: string
}[] = [
  { value: '', label: 'Semua' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'responded', label: 'Direspons' },
  { value: 'closed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

const InquiriesPage = () => {
  const navigate = useNavigate()
  const { isCustomer } = useAuth()

  const [showInquiry, setShowInquiry] = useState(false)

  const {
    inquiries,
    totalRecords,

    search,
    setSearch,
    handleClearSearch,

    status,
    setStatus,

    error,
    isLoading,
    isValidating,
    isFetching,
    isEmpty,
    isReachingEnd,

    observerTargetRef,
    refresh,
  } = useInquiryList()

  return (
    <Shell title="Inquiry" showBack>
      <div className="mx-auto w-full max-w-5xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-foreground">Inquiry</h1>

            <p className="mt-1 text-xs text-muted-foreground">
              {isCustomer
                ? 'Kelola permintaan Anda kepada sales'
                : 'Kelola permintaan dari pelanggan'}
            </p>
          </div>

          {isCustomer && (
            <button
              type="button"
              onClick={() => setShowInquiry(true)}
              className="
                flex shrink-0 items-center justify-center
                gap-1.5 rounded-xl bg-accent
                px-3 py-2.5 text-sm font-semibold
                text-accent-foreground
              "
            >
              <Plus size={17} />
              Inquiry Baru
            </button>
          )}
        </div>

        {/* Search */}
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-white px-3">
            <Search size={18} className="shrink-0 text-muted-foreground" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                isCustomer
                  ? 'Cari nomor inquiry atau produk...'
                  : 'Cari inquiry, pelanggan, atau produk...'
              }
              className="
                h-11 w-full min-w-0
                bg-transparent text-sm outline-none
              "
            />

            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Hapus pencarian"
                className="p-1 text-muted-foreground"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-label="Refresh inquiry"
            disabled={isValidating}
            onClick={() => void refresh()}
            className="
              flex h-11 w-11 shrink-0 items-center
              justify-center rounded-xl border border-border
              bg-white hover:bg-secondary
              disabled:opacity-50
            "
          >
            <RefreshCw size={17} className={isValidating ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Status filter */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((filter) => {
            const active = status === filter.value

            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => setStatus(filter.value)}
                className={`
                  shrink-0 whitespace-nowrap rounded-full
                  border px-3.5 py-2 text-xs font-medium
                  transition-colors
                  ${
                    active
                      ? 'border-accent bg-accent text-accent-foreground'
                      : 'border-border bg-white text-muted-foreground hover:bg-secondary'
                  }
                `}
              >
                {filter.label}
              </button>
            )
          })}
        </div>

        {/* Summary */}
        {!isLoading && !error && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {totalRecords.toLocaleString('id-ID')} inquiry
            </p>

            {isValidating && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 size={12} className="animate-spin" />
                Memperbarui...
              </span>
            )}
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="animate-pulse space-y-3 rounded-xl border border-border bg-white p-4"
              >
                <div className="flex justify-between gap-4">
                  <div className="h-4 w-32 rounded bg-secondary" />
                  <div className="h-5 w-20 rounded-full bg-secondary" />
                </div>

                <div className="h-3 w-24 rounded bg-secondary" />
                <div className="h-16 rounded-lg bg-secondary" />
                <div className="h-3 w-3/4 rounded bg-secondary" />
                <div className="h-3 w-1/2 rounded bg-secondary" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
            <p className="text-sm font-medium text-red-700">Gagal memuat inquiry</p>

            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-2 text-xs font-semibold text-red-600 underline"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !error && isEmpty && (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-white px-4 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
              <MessageSquare size={26} className="text-muted-foreground" />
            </div>

            <h3 className="mt-4 text-sm font-semibold">
              {search || status ? 'Inquiry tidak ditemukan' : 'Belum ada inquiry'}
            </h3>

            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              {search || status
                ? 'Coba gunakan kata kunci atau filter lainnya.'
                : isCustomer
                  ? 'Kirim permintaan harga, stok, atau informasi produk kepada sales Anda.'
                  : 'Permintaan dari pelanggan akan muncul di sini.'}
            </p>

            {isCustomer && !search && !status && (
              <button
                type="button"
                onClick={() => setShowInquiry(true)}
                className="mt-4 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground"
              >
                Buat Inquiry
              </button>
            )}
          </div>
        )}

        {/* Inquiry list */}
        {!isLoading && inquiries.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {inquiries.map((inquiry) => (
              <InquiryCard
                key={inquiry.id}
                inquiry={inquiry}
                isCustomer={isCustomer}
                onClick={() => navigate(`/inquiries/${inquiry.id}`)}
              />
            ))}
          </div>
        )}

        {/* Infinite scroll */}
        {!isReachingEnd && !error && (
          <div ref={observerTargetRef} className="flex min-h-8 items-center justify-center">
            {!isLoading && isFetching && (
              <Loader2 size={20} className="animate-spin text-muted-foreground" />
            )}
          </div>
        )}

        {/* End of list */}
        {!isLoading && isReachingEnd && inquiries.length > 0 && (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Semua inquiry telah ditampilkan
          </p>
        )}
      </div>

      <InquiryDialog
        open={showInquiry}
        onClose={() => setShowInquiry(false)}
        onSuccess={() => {
          void refresh()
        }}
      />
    </Shell>
  )
}

export default InquiriesPage
