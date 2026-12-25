import { useCatalogProducts } from '@contexts'

export const useCatalogInquiry = (
  isNonCustomer: boolean,
  favoriteOnly = false,
) => {
  const filterFavorite = !isNonCustomer && favoriteOnly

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
    filterFavorite,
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
  } = useCatalogProducts('pricelist', filterFavorite)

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