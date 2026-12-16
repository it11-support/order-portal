import { useState } from 'react'
import { toast } from 'sonner'
import { api } from '@lib'
import { useCatalogProducts, useOrders } from '@contexts'
import { InquiryItem } from '../types'

type CatalogMode = 'history' | 'inquiry'

export const useCatalogInquiry = (isNonCustomer: boolean) => {
  const [catalogMode, setCatalogMode] = useState<CatalogMode>('history')

  const [inquiryItems, setInquiryItems] = useState<InquiryItem[]>([])

  const [sendingInquiry, setSendingInquiry] = useState(false)

  const { refreshOrders } = useOrders()

  const {
    products: catalogProducts,
    loading: catalogLoading,
    isFetching: catalogFetching,
    isReachingEnd: catalogReachingEnd,
    loadMore: loadMoreCatalog,
    total: catalogTotal,
    error: catalogError,
    isSuggestedResult,
  } = useCatalogProducts(
    isNonCustomer ? undefined : catalogMode === 'history' ? 'actual' : 'pricelist',
  )

  type CatalogProduct = (typeof catalogProducts)[number]

  const addInquiryProduct = (product: CatalogProduct) => {
    const itemCode = product.itemCode

    setInquiryItems((items) =>
      items.some((item) => item.itemCode === itemCode)
        ? items.filter((item) => item.itemCode !== itemCode)
        : [
          ...items,
          {
            itemCode,
            name: product.itemName ?? itemCode ?? 'Produk',
          },
        ],
    )
  }

  const submitInquiry = async () => {
    if (sendingInquiry || inquiryItems.length === 0) return

    setSendingInquiry(true)

    try {
      await api.post('/requests', {
        kind: 'quote',
        status: 'pending',
        items: inquiryItems.map(({ itemCode }) => ({
          itemCode,
          qty: 1,
        })),
      })

      setInquiryItems([])
      toast.success('Inquiry berhasil dikirim')

      await refreshOrders()
    } catch (error) {
      console.error('Gagal mengirim inquiry', error)

      toast.error('Inquiry gagal dikirim. Pilihan produk tetap tersimpan.')
    } finally {
      setSendingInquiry(false)
    }
  }

  return {
    catalogMode,
    setCatalogMode,
    inquiryItems,
    sendingInquiry,
    catalogProducts,
    catalogLoading,
    catalogFetching,
    catalogReachingEnd,
    loadMoreCatalog,
    catalogTotal,
    catalogError,
    addInquiryProduct,
    submitInquiry,
    isSuggestedResult,
  }
}
