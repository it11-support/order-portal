import { useRef, useState } from 'react'
import { useSWRConfig } from 'swr'
import type { ApiResponse, Product } from '@repo/shared'

import { useAuth } from '@contexts'
import { api } from '@/lib'

type CatalogResponse = ApiResponse<Product> & {
  suggestions?: Product[]
}

type FavoriteResponse = {
  data: {
    productId: string
    isFavorite: boolean
  }
}

const isCatalogKey = (key: unknown): key is string =>
  typeof key === 'string' &&
  (
    key.startsWith('/categories/products?') ||
    key.startsWith('$inf$/categories/products?')
  )

const updateCatalogResponse = (
  response: CatalogResponse,
  productId: string,
  isFavorite: boolean,
  favoriteOnly = false,
): CatalogResponse => {
  const updateProducts = (products: Product[]) =>
    products
      .map((product) =>
        String(product.id) === productId
          ? { ...product, isFavorite }
          : product,
      )
      .filter(
        (product) => !favoriteOnly || product.isFavorite,
      )

  return {
    ...response,
    data: updateProducts(response.data ?? []),
    suggestions: response.suggestions
      ? updateProducts(response.suggestions)
      : undefined,
  }
}

export const useFavoriteProduct = () => {
  const { isCustomer, user } = useAuth()
  const { mutate, cache } = useSWRConfig()

  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updatingRef = useRef(false)

  const identity = user
    ? `${user.role.name}:${user.id}`
    : ''

  const getCatalogKeys = () =>
    Array.from(cache.keys()).filter(
      (key) =>
        isCatalogKey(key) &&
        new URLSearchParams(
          key.slice(key.indexOf('?') + 1),
        ).get('viewer') === identity,
    )

  const updateCache = async (
    keys: string[],
    productId: string,
    isFavorite: boolean,
  ) => {
    await Promise.all(
      keys.map((key) => {
        const params = new URLSearchParams(
          key.slice(key.indexOf('?') + 1),
        )

        const favoriteOnly =
          params.get('favoriteOnly') === 'true'

        return mutate<CatalogResponse | CatalogResponse[]>(
          key,
          (current) => {
            if (!current) return current

            if (Array.isArray(current)) {
              return current.map((page) =>
                updateCatalogResponse(
                  page,
                  productId,
                  isFavorite,
                  favoriteOnly,
                ),
              )
            }

            return updateCatalogResponse(
              current,
              productId,
              isFavorite,
              favoriteOnly,
            )
          },
          { revalidate: false },
        )
      }),
    )
  }

  const toggleFavorite = async (product: Product) => {
    if (
      !isCustomer ||
      !identity ||
      product.id == null ||
      updatingRef.current
    ) {
      return
    }

    const productId = String(product.id)
    const previousFavorite = product.isFavorite ?? false
    const nextFavorite = !previousFavorite

    const keys = getCatalogKeys()

    updatingRef.current = true
    setIsUpdating(true)
    setError(null)

    try {
      await updateCache(keys, productId, nextFavorite)

      const endpoint = `/categories/products/${productId}/favorite`

      const response = nextFavorite
        ? await api.put<FavoriteResponse>(endpoint, {})
        : await api.delete<FavoriteResponse>(endpoint)

      await updateCache(
        getCatalogKeys(),
        productId,
        response.data.data.isFavorite,
      )
    } catch (err) {
      await updateCache(
        getCatalogKeys(),
        productId,
        previousFavorite,
      )

      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui produk favorit.',
      )
    } finally {
      try {
        await Promise.all(
          getCatalogKeys().map((key) => mutate(key)),
        )
      } finally {
        updatingRef.current = false
        setIsUpdating(false)
      }
    }
  }

  return {
    toggleFavorite,
    isUpdating,
    error,
  }
}