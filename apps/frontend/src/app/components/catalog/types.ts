import { useCart, useCatalogProducts, useOrders } from '@/app/contexts'
import { CartItem, Product } from '@repo/shared'
import { RefObject } from 'react'


export type CatalogHeaderProps = {
  name?: string | null
  cardCode?: string | null
  search: string
  onSearch: () => void
  onClearSearch: () => void
}

export type Draft = ReturnType<typeof useOrders>['orders'][number]

export type SavedDraftsProps = {
  drafts: Draft[]
  expandedDraftId: string | null
  editingDraftId: string | null
  draftActionId: string | null
  savingDraft: boolean
  onExpand: (id: string | null) => void
  onContinue: (draft: Draft) => void
  onCancel: (id: string) => void
}


export type CatalogProduct = ReturnType<typeof useCatalogProducts>['products'][number]

export type Cart = ReturnType<typeof useCart>['cart']

export type InquiryItem = {
  itemCode: string
  name: string
}

export type CatalogSectionData = {
  products: Product[]
  loading: boolean
  fetching: boolean
  reachingEnd: boolean
  total: number
  loadMore: () => void
  isSuggestedResult: boolean
}


export type CatalogProductsProps = CatalogSectionData & {
  isCustomer: boolean
  isNonCustomer: boolean
  cart: CartItem[]
  catalogRef: RefObject<HTMLElement | null>
  otherProducts?: CatalogSectionData
  favoriteOnly: boolean
  onFavoriteOnlyChange: (value: boolean) => void
}

export type InquiryActionBarProps = {
  count: number
  sending: boolean
  onSubmit: () => void | Promise<void>
}

export type CartActionBarProps = {
  cart: Cart
  editingDraftId: string | null
  savingDraft: boolean
  onSave: () => void | Promise<void>
  onSubmit: () => void | Promise<void>
  onExitDraft: () => void
  onCancelDraft: (id: string) => void
  notes: string
  onNotesChange: (notes: string) => void
}
