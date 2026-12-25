import type { AuthenticatedRequest } from '@/auth'
import { loadCatalog, loadPriceChanges, prepareCatalogProducts, serializeCatalogProducts } from '../categories'


type ReorderEligibility = {
  status: string
  sap: {
    status: 'open' | 'closed' | 'unknown' | 'canceled'
  } | null
}

type ReorderSourceItem = {
  itemCode: string
  itemName: string
  salesUnit: string | null
  qty: number
}

type UnavailableReorderItem = ReorderSourceItem & {
  reason: string
}

type ReorderItem = {
  product: ReturnType<typeof serializeCatalogProducts>[number]
  qty: number
}

type ReorderResult = {
  items: ReorderItem[]
  unavailableItems: UnavailableReorderItem[]
}

// ============================================================
// HELPERS
// ============================================================

const normalize = (value?: string | null): string =>
  value?.trim().toUpperCase() ?? ''

const isRecord = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value)

// ============================================================
// ELIGIBILITY
// ============================================================

export const canReorder = ({
  status,
  sap,
}: ReorderEligibility): boolean => {
  switch (status) {
    case 'cancelled':
      return (
        sap === null ||
        sap.status === 'closed' ||
        sap.status === 'canceled'
      )

    case 'invoiced':
      return sap?.status === 'closed'

    default:
      return false
  }
}

// ============================================================
// EXTRACT ORDER ITEMS
// ============================================================

export const extractReorderItems = (
  items: unknown,
): ReorderSourceItem[] => {
  if (!Array.isArray(items)) return []

  return items.flatMap((item) => {
    if (!isRecord(item) || !isRecord(item.product)) {
      return []
    }

    const product = item.product

    const itemCode =
      typeof product.itemCode === 'string'
        ? product.itemCode.trim()
        : ''

    const qty =
      typeof item.qty === 'number' ||
        typeof item.qty === 'string'
        ? Number(item.qty)
        : NaN

    if (
      !itemCode ||
      !Number.isFinite(qty) ||
      qty <= 0
    ) {
      return []
    }

    return [
      {
        itemCode,
        itemName:
          typeof product.itemName === 'string'
            ? product.itemName
            : itemCode,
        salesUnit:
          typeof product.salesUnit === 'string'
            ? product.salesUnit
            : null,
        qty,
      },
    ]
  })
}

// ============================================================
// PREPARE REORDER
// ============================================================

export const prepareReorder = async (
  req: AuthenticatedRequest,
  orderItems: unknown,
): Promise<ReorderResult | null> => {
  const sourceItems = extractReorderItems(orderItems)

  const items: ReorderItem[] = []
  const unavailableItems: UnavailableReorderItem[] = []

  if (!sourceItems.length) {
    return {
      items,
      unavailableItems,
    }
  }

  const itemCodes = [
    ...new Set(
      sourceItems.map((item) => item.itemCode),
    ),
  ]

  const catalog = await loadCatalog(req, {
    category: '',
    search: '',
    itemCodes,
  })

  if (catalog.priceCustomerId === null) {
    return null
  }

  const { prices, filtered } =
    await prepareCatalogProducts(catalog, '')

  const productMap = new Map(
    catalog.products.map((product) => [
      normalize(product.itemCode),
      product,
    ]),
  )

  const serializedProducts = filtered.length
    ? serializeCatalogProducts(
      filtered,
      prices,
      await loadPriceChanges(
        catalog.priceCustomerId,
        filtered,
      ),
    )
    : []

  const pricedProductMap = new Map(
    serializedProducts.map((product) => [
      normalize(product.itemCode),
      product,
    ]),
  )

  for (const sourceItem of sourceItems) {
    const itemCode = normalize(sourceItem.itemCode)

    const masterProduct = productMap.get(itemCode)

    if (!masterProduct) {
      unavailableItems.push({
        ...sourceItem,
        reason: 'Produk tidak ditemukan atau tidak aktif.',
      })

      continue
    }

    const product = pricedProductMap.get(itemCode)

    if (!product) {
      unavailableItems.push({
        ...sourceItem,
        reason: 'Harga produk tidak tersedia.',
      })

      continue
    }

    const previousUnit = normalize(
      sourceItem.salesUnit,
    )

    const currentUnit = normalize(
      product.salesUnit,
    )

    if (
      !previousUnit ||
      !currentUnit ||
      previousUnit !== currentUnit
    ) {
      unavailableItems.push({
        ...sourceItem,
        reason: 'Satuan produk berubah atau tidak tersedia.',
      })

      continue
    }

    items.push({
      product,
      qty: sourceItem.qty,
    })
  }

  return {
    items,
    unavailableItems,
  }
}