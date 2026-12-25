import { prisma } from "@/utils"

export const loadFavoriteProductIds = async (
  userId: number | bigint | null,
): Promise<Set<string>> => {
  if (userId === null) {
    return new Set()
  }

  const favorites = await prisma.favoriteProduct.findMany({
    where: {
      userId: Number(userId),
    },
    select: {
      productId: true,
    },
  })

  return new Set(
    favorites.map(({ productId }) => productId.toString()),
  )
}

export const filterFavoriteProducts = <
  T extends { id: string | number | bigint },
>(
  products: T[],
  favoriteIds: ReadonlySet<string>,
  favoriteOnly: boolean,
): T[] => {
  if (!favoriteOnly) return products

  return products.filter((product) =>
    favoriteIds.has(product.id.toString()),
  )
}

export const attachFavoriteStatus = <
  T extends { id: string | number | bigint },
>(
  products: T[],
  favoriteIds: ReadonlySet<string>,
): Array<T & { isFavorite: boolean }> =>
  products.map((product) => ({
    ...product,
    isFavorite: favoriteIds.has(product.id.toString()),
  }))

export const addFavoriteProduct = async (
  userId: number | bigint,
  productId: bigint,
) => {
  const normalizedUserId = Number(userId)

  await prisma.favoriteProduct.upsert({
    where: {
      userId_productId: {
        userId: normalizedUserId,
        productId,
      },
    },
    create: {
      userId: normalizedUserId,
      productId,
    },
    update: {},
  })
}

export const removeFavoriteProduct = async (
  userId: number | bigint,
  productId: bigint,
) => {
  await prisma.favoriteProduct.deleteMany({
    where: {
      userId: Number(userId),
      productId,
    },
  })
}

export const isFavoriteProductAvailable = async (
  productId: bigint,
) => {
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      isActive: true,
    },
    select: {
      id: true,
    },
  })

  return product !== null
}