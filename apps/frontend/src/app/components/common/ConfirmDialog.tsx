import { useEffect, useId, useRef, useState } from 'react'
import { Loader2, X } from 'lucide-react'

type ConfirmDialogProps = {
  open: boolean
  title: string
  text: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'primary' | 'danger'
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

const ConfirmDialog = ({
  open,
  title,
  text,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'primary',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const processingRef = useRef(false)

  const titleId = useId()
  const textId = useId()

  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (open && !dialog.open) {
      setError(null)
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleCancel = () => {
    if (processingRef.current) return

    onCancel()
  }

  const handleConfirm = async () => {
    if (processingRef.current) return

    processingRef.current = true
    setProcessing(true)
    setError(null)

    try {
      await onConfirm()
      onCancel()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan. Silakan coba kembali.')
    } finally {
      processingRef.current = false
      setProcessing(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={textId}
      onCancel={(event) => {
        event.preventDefault()
        handleCancel()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleCancel()
        }
      }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-white p-0 shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-base font-bold text-slate-900">
            {title}
          </h2>

          <button
            type="button"
            onClick={handleCancel}
            disabled={processing}
            aria-label="Tutup dialog"
            className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <p id={textId} className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
          {text}
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-2">
          <button
            type="button"
            autoFocus
            disabled={processing}
            onClick={handleCancel}
            className="flex min-h-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => void handleConfirm()}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold text-white disabled:opacity-50 ${
              variant === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-accent hover:bg-accent/90'
            }`}
          >
            {processing ? <Loader2 size={18} className="animate-spin" /> : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
