import { RefObject } from "react"
import { CartItem } from "../cart"
import { Product } from "../product"
import { Order } from "../order"

export type Draft = Order
export type CatalogProduct = Product
export type Cart = CartItem[]

export type SavedDraftsProps = {
  drafts: Draft[]
  expandedDraftId: string | null
  editingDraftId: string | null
  draftActionId: string | null
  savingDraft: boolean
  onExpand: (_id: string | null) => void
  onContinue: (_draft: Draft) => void
  onCancel: (_id: string) => void
}

export type CartActionBarProps = {
  cart: Cart
  editingDraftId: string | null
  savingDraft: boolean
  onSave: () => void | Promise<void>
  onSubmit: () => void | Promise<void>
  onExitDraft: () => void
  onCancelDraft: (_id: string) => void
  notes: string
  onNotesChange: (_notes: string) => void
}

export type ActiveDraftSummaryProps = {
  cart: Cart
  total: number
  isSavedDraft: boolean
  onCancel: () => void
  onSave: () => void | Promise<void>
  onSubmit: () => void | Promise<void>
  disabled?: boolean
}

export type CatalogHeaderProps = {
  name?: string | null
  cardCode?: string | null
  search: string
  onSearch: () => void
  onClearSearch: () => void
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
  onFavoriteOnlyChange: (_value: boolean) => void
}

export type InquiryActionBarProps = {
  count: number
  sending: boolean
  onSubmit: () => void | Promise<void>
}

export type CatalogSectionProps = CatalogSectionData & {
  title: string
  description: string
  cart: Cart
  favoriteOnly?: boolean
  showFavorite?: boolean
}