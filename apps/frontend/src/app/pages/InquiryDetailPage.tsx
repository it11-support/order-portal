import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  ArrowLeft,
  MessageSquare,
  MessageSquareReply,
  Package,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Loader2,
} from 'lucide-react'

import { Shell } from '@layouts'
import { Loader } from '@components'
import { useAuth } from '@/app/contexts/authHook'

import { useInquiryActions, useInquiryDetail } from '../components/inquiry/hooks'
import { InquiryDetailInfo } from '../components/inquiry/InquiryDetailInfo'
import { InquiryItemCard } from '../components/inquiry/InquiryItemCard'
import { InquiryThread } from '../components/inquiry/InquiryThread'

type ConfirmAction = 'close' | 'cancel' | null

const InquiryDetailPage = () => {
  const navigate = useNavigate()
  const { inquiryId } = useParams<{ inquiryId: string }>()

  const { isCustomer } = useAuth()

  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null)

  const [actionError, setActionError] = useState('')

  const { inquiry, error, isLoading, isValidating, refresh } = useInquiryDetail(inquiryId)

  const { closeInquiry, cancelInquiry, isClosing, isCancelling } = useInquiryActions()

  const isProcessing = isClosing || isCancelling

  const canCancel = isCustomer && inquiry?.status === 'pending'

  const canClose = inquiry?.status === 'responded'

  const handleConfirmAction = async () => {
    if (!inquiry || !confirmAction || isProcessing) return

    setActionError('')

    try {
      if (confirmAction === 'close' && canClose) {
        await closeInquiry(inquiry.id)
      } else if (confirmAction === 'cancel' && canCancel) {
        await cancelInquiry(inquiry.id)
      } else {
        return
      }

      setConfirmAction(null)

      void refresh()
    } catch (err) {
      const apiError = err as {
        response?: {
          data?: {
            message?: string
          }
        }
      }

      setActionError(apiError.response?.data?.message || 'Gagal memproses inquiry.')
    }
  }

  const handleOpenConfirm = (action: Exclude<ConfirmAction, null>) => {
    setActionError('')
    setConfirmAction(action)
  }

  if (isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <Loader />
      </div>
    )
  }

  if (!inquiry) {
    return (
      <Shell title="Inquiry Detail" showBack>
        <div className="mx-auto max-w-2xl space-y-4">
          <button
            type="button"
            onClick={() => navigate('/inquiries')}
            className="flex items-center gap-2 text-sm font-medium"
          >
            <ArrowLeft size={18} />
            Kembali
          </button>

          <div className="rounded-xl border border-border bg-white p-8 text-center">
            <MessageSquare size={32} className="mx-auto text-muted-foreground" />

            <p className="mt-3 text-sm font-semibold">
              {error ? 'Gagal memuat inquiry' : 'Inquiry tidak ditemukan'}
            </p>

            {error && (
              <button
                type="button"
                onClick={() => void refresh()}
                className="mt-3 text-sm font-medium text-accent"
              >
                Coba lagi
              </button>
            )}
          </div>
        </div>
      </Shell>
    )
  }

  return (
    <Shell title="Inquiry Detail" showBack>
      <div className="mx-auto w-full max-w-5xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Kembali ke inquiry"
              onClick={() => navigate('/inquiries')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-white hover:bg-secondary"
            >
              <ArrowLeft size={19} />
            </button>

            <div className="min-w-0">
              <h1 className="text-lg font-bold">Detail Inquiry</h1>

              <p className="truncate text-xs text-muted-foreground">{inquiry.inquiryNumber}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Refresh inquiry"
            disabled={isValidating}
            onClick={() => void refresh()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-white hover:bg-secondary disabled:opacity-50"
          >
            <RefreshCw size={17} className={isValidating ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Main layout */}
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left column */}
          <div className="min-w-0 space-y-4">
            <InquiryDetailInfo inquiry={inquiry} />           

            {/* Products */}
            {inquiry.items.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package size={17} className="text-muted-foreground" />

                    <h3 className="text-sm font-semibold">Produk Inquiry</h3>
                  </div>

                  <span className="text-xs text-muted-foreground">
                    {inquiry.items.length} produk
                  </span>
                </div>

                {inquiry.items.map((item) => (
                  <InquiryItemCard key={item.id} item={item} />
                ))}
              </section>
            )}

            {/* Thread percakapan */}
            <InquiryThread key={inquiry.id} inquiry={inquiry} />

            {/* Sales response */}
            {inquiry.respondedAt && isCustomer && (
              <section className="rounded-xl border border-border bg-white p-4">
                <div className="flex items-center gap-2">
                  <MessageSquareReply size={18} className="text-accent" />

                  <h3 className="text-sm font-semibold">Respons Sales</h3>
                </div>

                <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">
                  {inquiry.salesNotes ||
                    'Sales telah memberikan respons. Lihat penawaran pada detail produk.'}
                </p>

                <p className="mt-3 text-xs text-muted-foreground">
                  {inquiry.salesPersonName || 'Sales'}
                </p>
              </section>
            )}
          </div>

          {/* Right column */}
          <div className="min-w-0 space-y-4 lg:sticky lg:top-20">
            {/* Waiting status */}
            {inquiry.status === 'pending' && isCustomer && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-amber-700">
                  <Clock size={18} />

                  <p className="text-sm font-semibold">Menunggu Respons Sales</p>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-amber-700">
                  Inquiry Anda telah dikirim. Anda akan menerima notifikasi ketika sales memberikan
                  respons.
                </p>
              </div>
            )}

            {/* Responded status */}
            {inquiry.status === 'responded' && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <div className="flex items-center gap-2 text-blue-700">
                  <MessageSquareReply size={18} />

                  <p className="text-sm font-semibold">Inquiry Telah Direspons</p>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-blue-700">
                  Respons telah tersedia. Inquiry dapat diselesaikan jika tidak ada informasi
                  tambahan yang diperlukan.
                </p>
              </div>
            )}

            {/* Closed status */}
            {inquiry.status === 'closed' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 size={18} />

                  <p className="text-sm font-semibold">Inquiry Selesai</p>
                </div>

                <p className="mt-2 text-xs text-emerald-700">Inquiry ini telah diselesaikan.</p>
              </div>
            )}

            {/* Cancelled status */}
            {inquiry.status === 'cancelled' && (
              <div className="rounded-xl border border-border bg-secondary/50 p-4">
                <div className="flex items-center gap-2">
                  <XCircle size={18} className="text-muted-foreground" />

                  <p className="text-sm font-semibold">Inquiry Dibatalkan</p>
                </div>

                <p className="mt-2 text-xs text-muted-foreground">
                  Inquiry ini tidak lagi diproses.
                </p>
              </div>
            )}

            {/* Actions */}
            {isCustomer && (canClose || canCancel) && (
              <div className="space-y-2 rounded-xl border border-border bg-white p-4">
                <h3 className="mb-3 text-sm font-semibold">Tindakan</h3>

                {canClose && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleOpenConfirm('close')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
                  >
                    <CheckCircle2 size={17} />
                    Selesaikan Inquiry
                  </button>
                )}

                {isCustomer && canCancel && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleOpenConfirm('cancel')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <XCircle size={17} />
                    Batalkan Inquiry
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation dialog */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => {
            if (!isProcessing) setConfirmAction(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-confirm-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
          >
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
                confirmAction === 'cancel'
                  ? 'bg-red-50 text-red-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {confirmAction === 'cancel' ? <XCircle size={25} /> : <CheckCircle2 size={25} />}
            </div>

            <h3 id="inquiry-confirm-title" className="text-base font-bold">
              {confirmAction === 'cancel' ? 'Batalkan Inquiry?' : 'Selesaikan Inquiry?'}
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {confirmAction === 'cancel'
                ? 'Inquiry ini akan dibatalkan dan tidak dapat direspons oleh sales.'
                : 'Inquiry akan ditandai selesai dan tidak dapat diproses kembali.'}
            </p>

            {actionError && (
              <p role="alert" className="mt-3 text-xs text-red-600">
                {actionError}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmAction(null)}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium disabled:opacity-50"
              >
                Kembali
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleConfirmAction()}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                  confirmAction === 'cancel' ? 'bg-red-600' : 'bg-accent text-accent-foreground'
                }`}
              >
                {isProcessing && <Loader2 size={16} className="animate-spin" />}

                {confirmAction === 'cancel' ? 'Ya, Batalkan' : 'Ya, Selesaikan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}

export default InquiryDetailPage
