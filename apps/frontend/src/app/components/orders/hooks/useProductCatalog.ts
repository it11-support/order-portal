import { useMemo } from 'react'
import useSWR from 'swr'
import { swrFetcher } from '@lib'
import type { Product } from '@repo/shared'

type ProductResponse = {
  data: Product[]
  suggestions?: Product[]
  meta: {
    current_page: number
    total_pages: number
    total_records: number
    limit: number
  }
}

export const useProductCatalog = (
  customerId: string,
  search: string,
  historyPage: number,
  pricelistPage: number,
  enabled: boolean,
) => {
  const productUrl =
    customerId && enabled
      ? `/categories/products?customerId=${encodeURIComponent(customerId)}&pageSize=20&search=${encodeURIComponent(search)}`
      : null

  const {
    data: historyData,
    isLoading: historyLoading,
    error: historyError,
  } = useSWR<ProductResponse>(
    productUrl ? `${productUrl}&priceSource=actual&page=${historyPage}` : null,
    swrFetcher,
    {
      keepPreviousData: false,
      revalidateOnFocus: false,
    },
  )

  const {
    data: pricelistData,
    isLoading: pricelistLoading,
    error: pricelistError,
  } = useSWR<ProductResponse>(
    productUrl ? `${productUrl}&priceSource=pricelist&page=${pricelistPage}` : null,
    swrFetcher,
    {
      keepPreviousData: false,
      revalidateOnFocus: false,
    },
  )

  const historyIsSuggestedResult =
    Boolean(search.trim()) &&
    (historyData?.data?.length ?? 0) === 0 &&
    (historyData?.suggestions?.length ?? 0) > 0

  const pricelistIsSuggestedResult =
    Boolean(search.trim()) &&
    (pricelistData?.data?.length ?? 0) === 0 &&
    (pricelistData?.suggestions?.length ?? 0) > 0

  const historyProducts = useMemo(
    () =>
      historyIsSuggestedResult
        ? historyData?.suggestions ?? []
        : historyData?.data ?? [],
    [
      historyIsSuggestedResult,
      historyData?.data,
      historyData?.suggestions,
    ],
  )

  const pricelistProducts = useMemo(
    () =>
      pricelistIsSuggestedResult
        ? pricelistData?.suggestions ?? []
        : pricelistData?.data ?? [],
    [
      pricelistIsSuggestedResult,
      pricelistData?.data,
      pricelistData?.suggestions,
    ],
  )

  const productSuggestions = useMemo(
    () =>
      [
        ...historyProducts.map((product) => ({
          product,
          source: 'History Pembelian',
        })),
        ...pricelistProducts.map((product) => ({
          product,
          source: 'Produk Lainnya',
        })),
      ].slice(0, 10),
    [historyProducts, pricelistProducts],
  )

  return {
    historyProducts,
    historyMeta: historyData?.meta,
    historyLoading,
    historyError,
    historyIsSuggestedResult,

    pricelistProducts,
    pricelistMeta: pricelistData?.meta,
    pricelistLoading,
    pricelistError,
    pricelistIsSuggestedResult,

    productSuggestions,
    suggestionsLoading: historyLoading || pricelistLoading,
  }
}
