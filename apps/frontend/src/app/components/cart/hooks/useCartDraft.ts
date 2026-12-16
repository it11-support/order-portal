import { useMemo, useState } from 'react'
import useSWRMutation from 'swr/mutation'
import { toast } from 'sonner'
import { api } from '@lib'
import { useCart, useOrders } from '@contexts'
import { useActiveDraft } from '@hooks'
import { useCartSummary } from './useCartSummary'
import { mapDraftItemsToCart } from '@/app/utils'
import { useNavigate } from 'react-router-dom'

type DraftUpdate = {
  items?: Array<{ itemCode: string; qty: number }>
  status?: 'pending' | 'cancelled'
}
const patchDraft = async (url: string, { arg }: { arg: DraftUpdate }) => {
  const response = await api.patch(url, arg)
  return response.data
}

export const useCartDraft = (onResetPriceChanges: () => void) => {
  const navigate = useNavigate()
  const { cart, setCart } = useCart()
  const { orders, refreshOrders, submitting } = useOrders()
  const { editingDraftId, setEditingDraftId } = useActiveDraft()
  const { getItems } = useCartSummary()
  const [draftBusy, setDraftBusy] = useState(false)

  // Orders remain owned by OrderContext; SWR Mutation handles draft writes.
  const savedDrafts = useMemo(
    () => orders.filter((o) => o.kind === 'order' && o.status === 'draft'),
    [orders],
  )
  const activeDraftId = savedDrafts.some((o) => o.id === editingDraftId) ? editingDraftId : null
  const { trigger: updateDraft, isMutating } = useSWRMutation(
    activeDraftId ? `/requests/${activeDraftId}` : null,
    patchDraft,
  )

  const openDraft = (id: string) => {
    const draft = savedDrafts.find((o) => o.id === id)
    if (!draft) return

    // Jika draft sudah aktif, langsung kembali ke katalog.
    if (activeDraftId === id) {
      navigate('/')
      return
    }

    if (
      cart.length > 0 &&
      !window.confirm(
        'Ganti isi keranjang aktif dengan draft ini? Perubahan yang belum disimpan akan hilang.',
      )
    ) {
      return
    }

    const validItems = (draft.items ?? []).filter(
      (item) => Boolean(item.product?.itemCode?.trim())
    )

    if (validItems.length !== (draft.items ?? []).length) {
      toast.error('Sebagian produk draft tidak tersedia. Draft tidak dibuka.')
      return
    }

    setCart(mapDraftItemsToCart(validItems))
    setEditingDraftId(id)
    onResetPriceChanges()

    toast.success('Draft dipilih sebagai keranjang aktif')

    // Pindah ke katalog produk
    navigate('/')
  }

  const saveActiveDraft = async (send = false) => {
    if (!activeDraftId || draftBusy || isMutating || submitting) return
    const items = getItems()
    if (!items.length) {
      toast.error('Draft tidak boleh kosong. Hapus draft melalui daftar draft.')
      return
    }
    setDraftBusy(true)
    try {
      await updateDraft({ items })
      if (send) await updateDraft({ status: 'pending' })
      await refreshOrders()
      setCart([])
      setEditingDraftId(null)
      onResetPriceChanges()
      toast.success(send ? 'Order berhasil dikirim' : 'Draft berhasil disimpan')
    } catch (e) {
      console.error('Gagal memproses draft', e)
      toast.error('Gagal memproses draft. Item tetap di keranjang.')
    } finally {
      setDraftBusy(false)
    }
  }

  return {
    savedDrafts,
    activeDraftId,
    draftBusy: draftBusy || isMutating,
    openDraft,
    saveActiveDraft,
  }
}
