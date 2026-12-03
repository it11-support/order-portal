import type { Response } from 'express'
import type { AuthenticatedRequest } from '@auth'
import { CatalogAccessError, loadCatalog } from '@/services/categories/catalog'
import { resolveCatalogPrices, filterAndSortProducts } from '@/services/categories/pricing'
import { loadPriceChanges } from '@/services/categories/price-changes'
import { serializeCatalogProducts } from '@/services/categories/serialize'

type CatalogQuery = {
  search: string
  category: string
  priceSource: string
  customerId?: string
  page: number
  pageSize: number
  shouldPaginate: boolean
}

const parseCatalogQuery = (req: AuthenticatedRequest): CatalogQuery => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
  const category = search
    ? ''
    : typeof req.query.category === 'string'
      ? req.query.category.trim()
      : ''
  const priceSource =
    typeof req.query.priceSource === 'string' ? req.query.priceSource.trim().toLowerCase() : ''
  const customerId =
    typeof req.query.customerId === 'string' && /^\d+$/.test(req.query.customerId)
      ? req.query.customerId
      : undefined
  const pageParam = typeof req.query.page === 'string' ? req.query.page : ''
  const pageSizeParam = typeof req.query.pageSize === 'string' ? req.query.pageSize : ''
  return {
    search,
    category,
    priceSource,
    customerId,
    shouldPaginate: Boolean(pageParam || pageSizeParam),
    page: Math.max(parseInt(pageParam, 10) || 1, 1),
    pageSize: Math.min(
      Math.max(parseInt(pageSizeParam, 10) || 20, 1),
      100,
    ),
  }
}

export const getProductsByCategory = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  const query = parseCatalogQuery(req)

  if (
    query.priceSource &&
    query.priceSource !== 'actual' &&
    query.priceSource !== 'pricelist'
  ) {
    res.status(400).json({
      message: 'Invalid priceSource. Use actual or pricelist.',
    })
    return
  }

  let catalog: Awaited<ReturnType<typeof loadCatalog>>

  try {
    catalog = await loadCatalog(req, query)
  } catch (error) {
    if (!(error instanceof CatalogAccessError)) throw error

    res.status(403).json({
      message: error.message,
    })
    return
  }

  res.setHeader('Cache-Control', 'no-store')

  if (!catalog.products.length) {
    res.status(200).json({
      data: [],
      meta: {
        current_page: query.page,
        total_pages: 0,
        total_records: 0,
        limit: query.shouldPaginate ? query.pageSize : 0,
      },
    })
    return
  }

  const prices = await resolveCatalogPrices(
    catalog.priceCustomerId,
    catalog.products,
  )

  const filtered = filterAndSortProducts(
    catalog.products,
    prices,
    catalog.priceCustomerId !== null,
    query.priceSource,
  )

  if (query.priceSource === 'actual') {
    filtered.sort((a, b) => {
      const dateA =
        prices.get(a.itemCode)?.lastInvoiceDate ?? ''

      const dateB =
        prices.get(b.itemCode)?.lastInvoiceDate ?? ''

      return dateB.localeCompare(dateA)
    })
  }

  const total = filtered.length

  const offset = (query.page - 1) * query.pageSize

  const products = query.shouldPaginate
    ? filtered.slice(offset, offset + query.pageSize)
    : filtered

  const data = products.length
    ? serializeCatalogProducts(
        products,
        prices,
        await loadPriceChanges(
          catalog.priceCustomerId,
          products,
        ),
      )
    : []

  res.status(200).json({
    data,
    meta: {
      current_page: query.page,
      total_pages: query.shouldPaginate
        ? Math.ceil(total / query.pageSize)
        : Number(total > 0),
      total_records: total,
      limit: query.shouldPaginate
        ? query.pageSize
        : products.length,
    },
  })
}