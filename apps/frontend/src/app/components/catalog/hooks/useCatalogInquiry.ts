import { useCatalogProducts } from '@contexts'

export const useCatalogInquiry = (isNonCustomer: boolean) => {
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
    isNonCustomer ? undefined : 'actual',
  )

  const {
    products: otherCatalogProducts,
    loading: otherCatalogLoading,
    isFetching: otherCatalogFetching,
    isReachingEnd: otherCatalogReachingEnd,
    loadMore: loadMoreOtherCatalog,
    total: otherCatalogTotal,
    error: otherCatalogError,
    isSuggestedResult: isOtherSuggestedResult,
  } = useCatalogProducts('pricelist')

  return {
    catalogProducts,
    catalogLoading,
    catalogFetching,
    catalogReachingEnd,
    loadMoreCatalog,
    catalogTotal,
    catalogError:
      catalogError || (!isNonCustomer ? otherCatalogError : undefined),
    isSuggestedResult,

    otherProducts: isNonCustomer
      ? undefined
      : {
        products: otherCatalogProducts,
        loading: otherCatalogLoading,
        fetching: otherCatalogFetching,
        reachingEnd: otherCatalogReachingEnd,
        total: otherCatalogTotal,
        loadMore: loadMoreOtherCatalog,
        isSuggestedResult: isOtherSuggestedResult,
      },
  }
}