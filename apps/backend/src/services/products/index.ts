import { Prisma } from '@/generated/prisma/client'
import { buildSearch, prisma } from '@/utils'
import type { Product } from '@/generated/prisma/client'

type SuggestProductsOptions = {
  keyword: string
  category?: string
  limit?: number
}

type ProductSuggestion = Omit<Product, 'id'> & {
  id: string
  score: number
}

export const suggestProducts = async ({
  keyword,
  category,
}: SuggestProductsOptions): Promise<ProductSuggestion[]> => {
  const search = buildSearch({
    keyword,
    fields: [
      'item_code',
      'item_name',
      'foreign_name',
    ],
    fuzzyFields: [
      'item_name',
      'foreign_name',
    ],
    threshold: 0.4,
    minLength: 3,
  })

  if (!search.enabled) return []

  return prisma.$queryRaw<ProductSuggestion[]>(Prisma.sql`
    SELECT
      p.id::text AS id,
      p.item_code AS "itemCode",
      p.item_name AS "itemName",
      p.foreign_name AS "foreignName",
      p.product_group_code AS "productGroupCode",
      p.product_group_name AS "productGroupName",
      p.product_category AS "productCategory",
      p.is_distributor AS "isDistributor",
      p.sales_unit AS "salesUnit",
      p.sales_pack_size AS "salesPackSize",
      p.launch_date AS "launchDate",
      p.is_active AS "isActive",
      p.created_at AS "createdAt",
      p.updated_at AS "updatedAt",
      p.vat_group AS "vatGroup",
      p.vat_rate AS "vatRate",
      p.inventory_unit AS "inventoryUnit",
      p.purchase_pack_size AS "purchasePackSize",
      p.purchase_unit AS "purchaseUnit",
      ${search.score} AS score
    FROM products p
    WHERE p.is_active = true
      ${category
      ? Prisma.sql`
              AND UPPER(p.product_category) = ${category.toUpperCase()}
            `
      : Prisma.empty
    }
      AND ${search.fuzzyWhere}
    ORDER BY
      score DESC,
      p.item_name ASC,
      p.id ASC
  `)
}