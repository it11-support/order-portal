import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api } from '@lib'
import { useActiveDraft } from '@hooks'
import { useCart, useOrders } from '@contexts'
import { mapDraftItemsToCart } from '@/app/utils'

type CartLine = {
  product: { itemCode: string }
  qty?: number
}

const orderItems = (lines: CartLine[]) =>
  lines
    .filter((item) => Number(item.qty ?? 0) > 0)
    .map((item) => ({
      itemCode: String(item.product.itemCode),
      qty: Number(item.qty),
    }))

export const useCatalogDrafts = (isCustomer: boolean) => {
  const { cart, setCart } = useCart()
  const { orders, refreshOrders, refreshDetail } = useOrders()
  const { editingDraftId, setEditingDraftId } = useActiveDraft()

  const [notes, setNotes] = useState('')
  const [savingDraft, setSavingDraft] = useState(false)

  const [draftActionId, setDraftActionId] = useState<string | null>(null)
  const [expandedDraftId, setExpandedDraftId] = useState<string | null>(null)

  const catalogRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (isCustomer) void refreshOrders()
  }, [isCustomer, refreshOrders])

  const savedDrafts = useMemo(
    () =>
      orders
        .filter((order) => order.status === 'draft')
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime(),
        ),
    [orders],
  )

  type SavedDraft = (typeof savedDrafts)[number]

  const resetActiveOrder = () => {
    setCart([])
    setNotes('')
    setEditingDraftId(null)
    setExpandedDraftId(null)
  }

  const continueDraft = (selectedDraft: SavedDraft) => {
    if (savingDraft) return

    const draft = orders.find((order) => order.id === selectedDraft.id)

    if (!draft || draft.status !== 'draft') {
      toast.error('Draft tidak ditemukan')
      return
    }

    if (editingDraftId === draft.id) {
      catalogRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
      return
    }

    if (
      editingDraftId &&
      !window.confirm(
        'Ganti draft aktif? Perubahan yang belum disimpan akan hilang.',
      )
    ) {
      return
    }

    if (
      !editingDraftId &&
      cart.length > 0 &&
      !window.confirm(
        'Ganti isi keranjang aktif dengan item draft ini? Item yang belum disimpan akan hilang dari keranjang aktif.',
      )
    ) {
      return
    }

    setCart(mapDraftItemsToCart(draft.items ?? []))
    setNotes(draft.notes ?? '')
    setEditingDraftId(draft.id)
    setExpandedDraftId(null)

    toast.success('Draft dipilih sebagai keranjang aktif')

    requestAnimationFrame(() => {
      catalogRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
  }

  const exitDraftEdit = () => {
    resetActiveOrder()
  }

  const confirmExitDraft = () => {
    if (!editingDraftId || savingDraft) return

    if (
      !window.confirm(
        'Keluar dari draft aktif? Perubahan lokal yang belum disimpan akan dibuang.',
      )
    ) {
      return
    }

    exitDraftEdit()
    toast.success('Keluar dari draft aktif')
  }

  const saveEditedDraft = async (submit = false) => {
    if (!editingDraftId || savingDraft) return

    const items = orderItems(cart)

    if (submit && items.length === 0) {
      toast.error('Order kosong tidak dapat dikirim.')
      return
    }

    setSavingDraft(true)

    try {
      const id = editingDraftId

      if (items.length === 0) {
        await api.patch(`/requests/${id}`, {
          status: 'cancelled',
        })

        toast.success('Draft kosong dibatalkan')
      } else {
        await api.patch(`/requests/${id}`, {
          items,
          notes,
        })

        if (submit) {
          await api.patch(`/requests/${id}`, {
            status: 'pending',
          })

          toast.success('Order berhasil dikirim')
        } else {
          toast.success('Perubahan draft tersimpan')
        }
      }

      resetActiveOrder()

      await Promise.all([
        refreshOrders(),
        refreshDetail(id),
      ])
    } catch (error) {
      console.error('Gagal memproses draft', error)

      toast.error(
        'Gagal memproses draft. Perubahan tetap berada di keranjang.',
      )
    } finally {
      setSavingDraft(false)
    }
  }

  const cancelSavedDraft = async (id: string) => {
    if (draftActionId || savingDraft) return

    setDraftActionId(id)

    try {
      await api.patch(`/requests/${id}`, {
        status: 'cancelled',
      })

      if (expandedDraftId === id) {
        setExpandedDraftId(null)
      }

      if (editingDraftId === id) {
        resetActiveOrder()
      }

      await refreshOrders()

      toast.success('Draft dihapus')
    } catch (error) {
      console.error('Gagal menghapus draft', error)
      toast.error('Gagal menghapus draft')
    } finally {
      setDraftActionId(null)
    }
  }

  const processCustomerOrder = async (submit = false) => {
    if (!isCustomer || savingDraft) return

    const items = orderItems(cart)

    if (items.length === 0) {
      toast.error(
        submit
          ? 'Order kosong tidak dapat dikirim.'
          : 'Draft kosong tidak dapat disimpan.',
      )
      return
    }

    if (editingDraftId) {
      await saveEditedDraft(submit)
      return
    }

    setSavingDraft(true)

    try {
      await api.post('/requests', {
        kind: 'order',
        status: submit ? 'pending' : 'draft',
        items,
        notes,
      })

      resetActiveOrder()

      toast.success(
        submit
          ? 'Order berhasil dikirim'
          : 'Draft berhasil disimpan',
      )

      await refreshOrders()
    } catch (error) {
      console.error('Gagal memproses order customer', error)

      toast.error(
        submit
          ? 'Gagal mengirim order. Keranjang tetap tersimpan.'
          : 'Gagal menyimpan draft. Keranjang tetap tersimpan.',
      )
    } finally {
      setSavingDraft(false)
    }
  }

  const saveCustomerDraft = () => {
    return processCustomerOrder(false)
  }

  const submitCustomerOrder = async () => {
    if (savingDraft || !cart.length) return

    await processCustomerOrder(true)
  }

  return {
    cart,
    notes,
    setNotes,

    savedDrafts,
    savingDraft,
    draftActionId,
    expandedDraftId,
    setExpandedDraftId,
    editingDraftId,

    catalogRef,
    continueDraft,
    exitDraftEdit,
    saveEditedDraft,
    cancelSavedDraft,
    saveCustomerDraft,
    submitCustomerOrder,
    confirmExitDraft,
    resetActiveOrder,
  }
}