import type { AuthenticatedRequest } from '@auth'
import type { ProductWhereInput } from '@/generated/prisma/models'
import { cache, normalizeItemCode, prisma, uniqueBy } from '@utils'
import {
  currentCustomer,
  customerItemCodes,
  customerPurchasedItemCodes,
} from '@/services/customer-catalog'
import { CACHE_KEYS, CACHE_TTL } from '../cache'
import { suggestProducts } from '../products'
import { filterAndSortProducts, resolveCatalogPrices } from './pricing'

export type CatalogProduct = Awaited<ReturnType<typeof prisma.product.findMany>>[number]

export class CatalogAccessError extends Error { }

export type CatalogOptions = {
  category: string
  search: string
  cardCode?: string
  fuzzy?: boolean
  itemCodes?: string[]
}

const searchWhere = (search: string): ProductWhereInput =>
  search
    ? {
      OR: [
        { itemName: { contains: search, mode: 'insensitive' } },
        { itemCode: { contains: search, mode: 'insensitive' } },
      ],
    }
    : {}

const byName = { itemName: 'asc' as const }

const productWhere = (
  options: Pick<CatalogOptions, 'category' | 'search' | 'fuzzy'>,
): ProductWhereInput => ({
  isActive: true,

  ...(options.category
    ? { productCategory: options.category }
    : {}),

  ...(!options.fuzzy
    ? searchWhere(options.search)
    : {}),
})

const findProducts = (
  where: ProductWhereInput,
): Promise<CatalogProduct[]> => {
  const fetchProducts = () =>
    prisma.product.findMany({
      where,
      orderBy: byName,
    })

  // Cache hanya untuk filter master produk yang dikenal.
  const cacheable =
    where.isActive === true &&
    Object.keys(where).every(
      (key) =>
        key === 'isActive' ||
        key === 'productCategory',
    ) &&
    (
      where.productCategory === undefined ||
      typeof where.productCategory === 'string'
    )

  if (!cacheable) {
    return fetchProducts()
  }

  const category =
    typeof where.productCategory === 'string'
      ? where.productCategory
      : undefined

  const key =
    category === undefined
      ? CACHE_KEYS.product.catalog
      : CACHE_KEYS.product.catalogByCategory(category)

  return cache.remember(
    key,
    CACHE_TTL.PRODUCT_CATALOG,
    fetchProducts,
  )
}

const findCatalogProducts = async (
  options: CatalogOptions,
): Promise<CatalogProduct[]> => {
  const where = productWhere(options)

  if (options.itemCodes !== undefined) {
    const itemCodes = [
      ...new Set(
        options.itemCodes
          .map((code) => code.trim())
          .filter(Boolean),
      ),
    ]

    if (!itemCodes.length) return []

    return findProducts({
      AND: [
        where,
        {
          itemCode: {
            in: itemCodes,
          },
        },
      ],
    })
  }

  if (!options.fuzzy) {
    return findProducts(where)
  }

  if (options.search.length < 3) {
    return []
  }

  const suggestions = await suggestProducts({
    keyword: options.search,
    category: options.category,
  })

  if (!suggestions.length) {
    return []
  }

  const itemCodes = suggestions.map(
    (product) => product.itemCode,
  )

  const products = await findProducts({
    ...where,
    itemCode: {
      in: itemCodes,
    },
  })

  const productMap = new Map(
    products.map((product) => [
      normalizeItemCode(product.itemCode),
      product,
    ]),
  )

  return itemCodes.flatMap((itemCode) => {
    const product = productMap.get(
      normalizeItemCode(itemCode),
    )

    return product ? [product] : []
  })
}

// Purchased products come first; normalize item codes before deduplication.
const mergeDistinct = (
  first: CatalogProduct[],
  second: CatalogProduct[],
): CatalogProduct[] =>
  uniqueBy(
    [...first, ...second],
    (product) => normalizeItemCode(product.itemCode),
  )

const purchasedFirst = (
  codes: string[],
  products: CatalogProduct[],
): CatalogProduct[] => {
  if (!codes.length || !products.length) {
    return mergeDistinct([], products)
  }

  const codeSet = new Set(codes)

  const purchased: CatalogProduct[] = []
  const others: CatalogProduct[] = []

  for (const product of products) {
    if (codeSet.has(product.itemCode)) {
      purchased.push(product)
    } else {
      others.push(product)
    }
  }

  return mergeDistinct(purchased, others)
}

export const resolveTargetCustomer = async (
  req: AuthenticatedRequest,
  cardCode: string,
) => {
  const target = await prisma.customers.findUnique({
    where: { CardCode: cardCode.trim() },
    select: {
      id: true,
      CardCode: true,
      IndustryC: true,
      SlpCode: true,
      NonActive: true,
    },
  })

  const role = req.user?.role.name

  const allowed = Boolean(
    target?.CardCode &&
    target.NonActive !== 'Y' &&
    (
      role === 'admin' ||
      (
        role === 'sales_admin' &&
        req.user?.slpCode != null &&
        target.SlpCode === req.user.slpCode
      )
    ),
  )

  if (!allowed || !target?.CardCode) {
    throw new CatalogAccessError(
      'Customer not found or access denied.',
    )
  }

  return {
    ...target,
    CardCode: target.CardCode,
  }
}


export const loadCatalog = async (
  req: AuthenticatedRequest,
  options: CatalogOptions,
): Promise<{
  products: CatalogProduct[]
  priceCustomerId: bigint | null
}> => {
  const { category, cardCode } = options

  if (req.user?.role.name === 'customer') {
    const customer = await currentCustomer(req)

    if (!customer?.CardCode) {
      return {
        products: [],
        priceCustomerId: null,
      }
    }

    if (category || options.itemCodes !== undefined) {
      return {
        products: await findCatalogProducts(options),
        priceCustomerId: customer.id,
      }
    }

    const [codes, products] = await Promise.all([
      customerItemCodes(
        customer.CardCode,
        customer.IndustryC ?? null,
      ),
      findCatalogProducts(options),
    ])

    return {
      products: purchasedFirst(codes, products),
      priceCustomerId: customer.id,
    }
  }

  if (cardCode) {
    const target = await resolveTargetCustomer(
      req,
      cardCode,
    )

    const [codes, products] = await Promise.all([
      customerPurchasedItemCodes(target.CardCode),
      findCatalogProducts(options),
    ])

    return {
      products: purchasedFirst(codes, products),
      priceCustomerId: target.id,
    }
  }

  return {
    products: await findCatalogProducts(options),
    priceCustomerId: null,
  }
}

export const prepareCatalogProducts = async (
  catalog: Awaited<ReturnType<typeof loadCatalog>>,
  priceSource = '',
) => {
  const prices = await resolveCatalogPrices(
    catalog.priceCustomerId,
    catalog.products,
  )

  const filtered = filterAndSortProducts(
    catalog.products,
    prices,
    catalog.priceCustomerId !== null,
    priceSource,
  )

  if (priceSource === 'actual') {
    filtered.sort((a, b) => {
      const dateA =
        prices.get(a.itemCode)?.lastInvoiceDate ?? ''

      const dateB =
        prices.get(b.itemCode)?.lastInvoiceDate ?? ''

      return dateB.localeCompare(dateA)
    })
  }

  return {
    prices,
    filtered,
  }
}
