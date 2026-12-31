import { PortalRequest, Product } from "@/generated/prisma/client"
import { PortalRequestGetPayload } from "@/generated/prisma/models"
import { EffectivePrice } from "../pricing"

export type DraftItemInput = {
  itemCode: string
  qty: number
  discountApplied?: number
}

export type DraftItemSnapshot = {
  product: Product
  qty: number
  price?: number
  finalPrice?: number | null
  vatRate?: number | null
  currency?: string | null
  priceSource?: string | null
  discountApplied?: number | null
  discountSource?: string | null
  lineTotal?: number | null
  discountOverride?: number | null
}

export type PreviousDraftItem = {
  itemCode: string
  price?: number | null
  acceptedPrice?: number | null
  currency?: string | null
  discountApplied?: number | null
  discountSource?: string | null
  priceSource?: string | null
  discountOverride?: number | null
  finalPrice?: number | null
  vatRate?: number | null
}

export type NormalizedItem = {
  itemCode: string
  qty: number
  price: number | null
  discountApplied?: number
}

export type DraftItemsResult = { ok: true; items: DraftItemSnapshot[] | null } | { ok: false }

export type RequestStatusRow = Pick<PortalRequest, 'id' | 'customerId' | 'status'> & {
  customer: {
    SlpCode: number | null
  }
}


export type RequestRow = PortalRequestGetPayload<{
  include: {
    customer: {
      select: {
        CntctPrsn: true
        CardName: true
        CardCode: true
        Cellular: true
        Phone1: true
        SalesName: true
      }
    }
    createdBy: {
      select: {
        name: true
      }
    }
  }
}>

export type SapDocumentStatus = 'open' | 'closed' | 'unknown'

export type SapViewData = {
  companyId: string | null
  docEntry: number | null
  docNum: number | null
  docStatus: SapDocumentStatus
  canceled: boolean
  syncedAt: string | null
  portalStatus?: string
}

export type SapView = SapViewData & {
  status: 'open' | 'closed' | 'canceled' | 'unknown'
}

export type RequestViews = Map<string, SapViewData>


export type RequestItem = {
  itemCode: string
  qty?: number
  discountApplied?: number
}

export type LinePrice = Pick<
  EffectivePrice,
  | 'price'
  | 'finalPrice'
  | 'basePrice'
  | 'currency'
  | 'source'
  | 'vatGroup'
  | 'vatRate'
  | 'discountApplied'
  | 'discountSource'
>

export type RequestSnapshotItem = {
  product: Omit<Product, 'vatRate'> & {
    vatRate?: number | null
    vatGroup?: string | null
    finalPrice?: number | null
  }
  qty: number
  price?: number
  currency?: string | null
  priceSource?: string | null
  lineTotal?: number | null
  discountApplied?: number | null
  discountSource?: string | null
  discountOverride?: number | null
  finalPrice?: number | null
  vatGroup?: string | null
  vatRate?: number | null
}

export type SnapshotOptions = {
  products: Product[]
  items: RequestItem[]
  prices: Map<string, LinePrice>
}