import type { Response } from 'express'
import type { AuthenticatedRequest } from '@auth'
import { CatalogAccessError, loadCatalog } from '@/services/categories/catalog'
import { resolveCatalogPrices, filterAndSortProducts } from '@/services/categories/pricing'
import { loadPriceChanges } from '@/services/categories/price-changes'
import { serializeCatalogProducts } from '@/services/categories/serialize'
import { attachFavoriteStatus, filterFavoriteProducts, loadFavoriteProductIds } from '@/services'

type CatalogQuery = {
  search: string
  category: string
  priceSource: string
  cardCode?: string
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
  const cardCode =
    typeof req.query.cardCode === 'string'
      ? req.query.cardCode.trim() || undefined
      : undefined
  const pageParam = typeof req.query.page === 'string' ? req.query.page : ''
  const pageSizeParam = typeof req.query.pageSize === 'string' ? req.query.pageSize : ''
  return {
    search,
    category,
    priceSource,
    cardCode,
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

  const favoriteOnly = req.query.favoriteOnly === 'true'

  const userId =
    req.user?.role.name === 'customer'
      ? req.user.id
      : null

  if (favoriteOnly && userId === null) {
    res.status(403).json({
      message: 'Favorite products are only available for customers.',
    })
    return
  }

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

  try {
    const [catalog, favoriteIds] = await Promise.all([
      loadCatalog(req, query),
      loadFavoriteProductIds(userId),
    ])

    const { prices, filtered } =
      await prepareCatalogProducts(
        catalog,
        query.priceSource,
      )

    const filteredProducts = filterFavoriteProducts(
      filtered,
      favoriteIds,
      favoriteOnly,
    )

    const total = filteredProducts.length
    const offset = (query.page - 1) * query.pageSize

    const products = query.shouldPaginate
      ? filteredProducts.slice(
        offset,
        offset + query.pageSize,
      )
      : filteredProducts

    const serialized = products.length
      ? serializeCatalogProducts(
        products,
        prices,
        await loadPriceChanges(
          catalog.priceCustomerId,
          products,
        ),
      )
      : []

    const data =
      userId !== null
        ? attachFavoriteStatus(serialized, favoriteIds)
        : serialized

    const shouldSuggest =
      !favoriteOnly &&
      total === 0 &&
      query.page === 1 &&
      query.search.length >= 3 &&
      (
        req.user?.role.name !== 'customer' ||
        catalog.priceCustomerId !== null
      )

    let suggestions: typeof data = []

    if (shouldSuggest) {
      const suggestedCatalog = await loadCatalog(req, {
        ...query,
        fuzzy: true,
      })

      if (suggestedCatalog.products.length) {
        const suggested = await prepareCatalogProducts(
          suggestedCatalog,
          query.priceSource,
        )

        const suggestedProducts =
          suggested.filtered.slice(0, 5)

        if (suggestedProducts.length) {
          const serializedSuggestions =
            serializeCatalogProducts(
              suggestedProducts,
              suggested.prices,
              await loadPriceChanges(
                suggestedCatalog.priceCustomerId,
                suggestedProducts,
              ),
            )

          suggestions =
            userId !== null
              ? attachFavoriteStatus(
                serializedSuggestions,
                favoriteIds,
              )
              : serializedSuggestions
        }
      }
    }

    res.setHeader('Cache-Control', 'no-store')

    res.status(200).json({
      data,
      suggestions,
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
  } catch (error) {
    if (!(error instanceof CatalogAccessError)) {
      throw error
    }

    res.status(403).json({
      message: error.message,
    })
  }
}

const prepareCatalogProducts = async (
  catalog: Awaited<ReturnType<typeof loadCatalog>>,
  priceSource: string,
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
      const dateA = prices.get(a.itemCode)?.lastInvoiceDate ?? ''
      const dateB = prices.get(b.itemCode)?.lastInvoiceDate ?? ''

      return dateB.localeCompare(dateA)
    })
  }

  return { prices, filtered }
}