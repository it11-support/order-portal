import { useMemo, useState } from 'react'
import { FileText, ChevronRight } from 'lucide-react'
import { useCart, useOrders } from '@contexts'
import { api } from '@lib'
import { toast } from 'sonner'
import { useActiveDraft } from '@hooks'
import ConfirmDialog from '../common/ConfirmDialog'
import { CartItem } from '@repo/shared'

type ConfirmAction = {
  type: 'open' | 'delete'
  draftId: string
}

const DraftOrdersList = () => {
  const { orders, refreshOrders } = useOrders()
  const { cart, setCart } = useCart()
  const { editingDraftId, setEditingDraftId } = useActiveDraft()

  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)

  const drafts = useMemo(
    () =>
      orders
        .filter((o) => o.kind === 'order' && o.status === 'draft')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [orders],
  )

  const openDraft = (draft: (typeof drafts)[number]) => {
    if (editingDraftId === draft.id) return

    const lines: CartItem[] = (draft.items ?? [])
      .filter((item) => item.product?.itemCode != null)
      .map((item) => ({
        product: {
          ...item.product!,
          price: item.price ?? item.product!.price ?? null,
          currency: item.currency ?? item.product!.currency ?? null,
          priceSource: item.priceSource ?? item.product!.priceSource ?? null,
        },
        qty: item.qty ?? 1,
      }))

    setCart(lines)
    setEditingDraftId(draft.id)
    setExpandedId(null)

    toast.success('Draft dibuka di keranjang aktif')
  }

  const removeDraft = async (id: string) => {
    if (busyId) return

    setBusyId(id)

    try {
      await api.patch(`/requests/${id}`, {
        status: 'cancelled',
      })

      if (editingDraftId === id) {
        setEditingDraftId(null)
        setCart([])
      }

      await refreshOrders()

      setExpandedId((current) => (current === id ? null : current))

      toast.success('Draft dihapus')
    } catch {
      throw new Error('Gagal menghapus draft. Silakan coba kembali.')
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirm = async () => {
    if (!confirmAction || busyId) return

    const { type, draftId } = confirmAction

    if (type === 'delete') {
      await removeDraft(draftId)
      return
    }

    const draft = drafts.find((item) => item.id === draftId)

    if (!draft) {
      throw new Error('Draft sudah tidak tersedia.')
    }

    openDraft(draft)
  }

  const confirmConfig = {
    open: {
      title: 'Ganti keranjang aktif?',
      text: 'Isi keranjang aktif akan diganti dengan draft ini. Perubahan yang belum disimpan akan hilang.',
      confirmLabel: 'Lanjutkan',
      variant: 'primary',
    },
    delete: {
      title: 'Hapus draft?',
      text: 'Draft pesanan ini akan dibatalkan dan tidak dapat dilanjutkan kembali.',
      confirmLabel: 'Hapus Draft',
      variant: 'danger',
    },
  } as const

  return (
    <section className="space-y-3" aria-label="Draft order di keranjang">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <FileText size={18} />
          Keranjang · Draft Order
        </h2>

        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs">{drafts.length} draft</span>
      </div>

      {drafts.length === 0 ? (
        <p className="text-xs text-muted-foreground">Belum ada draft tersimpan.</p>
      ) : (
        drafts.map((draft) => {
          const items = draft.items ?? []
          const expanded = expandedId === draft.id
          const isActive = editingDraftId === draft.id

          return (
            <div key={draft.id} className="rounded-xl border border-border bg-white p-3">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpandedId(expanded ? null : draft.id)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <div>
                  <p className="text-sm font-semibold">
                    Draft · {new Date(draft.createdAt).toLocaleDateString('id-ID')}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {items.length} produk · {items.reduce((n, item) => n + (item.qty ?? 0), 0)} unit
                    {isActive ? ' · Aktif' : ''}
                  </p>
                </div>

                <ChevronRight
                  size={18}
                  className={`transition-transform ${expanded ? 'rotate-90' : ''}`}
                />
              </button>

              {expanded && (
                <div className="mt-3 space-y-3 border-t border-border pt-3">
                  {items.map((item, index) => (
                    <p key={`${item.product?.id ?? index}-${index}`} className="text-xs">
                      {item.product?.itemName ?? 'Produk'} · {item.qty ?? 0} unit
                    </p>
                  ))}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={busyId !== null || isActive}
                      onClick={() => {
                        if (cart.length > 0) {
                          setConfirmAction({
                            type: 'open',
                            draftId: draft.id,
                          })
                        } else {
                          openDraft(draft)
                        }
                      }}
                      className="rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {isActive ? 'Cart Aktif' : 'Lanjutkan'}
                    </button>

                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() =>
                        setConfirmAction({
                          type: 'delete',
                          draftId: draft.id,
                        })
                      }
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {busyId === draft.id ? 'Menghapus...' : 'Hapus'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })
      )}

      {confirmAction && (
        <ConfirmDialog
          open
          {...confirmConfig[confirmAction.type]}
          onConfirm={handleConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </section>
  )
}

export default DraftOrdersList
