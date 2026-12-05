import { prisma, buildSearch } from '@/utils'
import { Prisma } from '@/generated/prisma/client'

type CustomerSuggestionParams = {
  keyword: string
  role?: string
  slpCode?: number | null
  customerId?: string | number | bigint | null
  limit?: number
}

type CustomerSuggestion = {
  id: string
  CardCode: string | null
  CardName: string | null
  score: number
}

export const suggestCustomers = async ({
  keyword,
  role,
  slpCode,
  customerId,
  limit = 5,
}: CustomerSuggestionParams): Promise<CustomerSuggestion[]> => {
  const search = buildSearch({
    keyword,
    fields: [
      'card_code',
      'card_name',
      'cntct_prsn',
      'phone1',
      'cellular',
      'address',
      'city',
    ],
    fuzzyFields: [
      'card_name',
      'cntct_prsn',
    ],
    threshold: 0.4,
  })

  if (!search.enabled) return []

  const conditions: Prisma.Sql[] = [
    Prisma.sql`"non_active" <> 'Y'`,
    Prisma.sql`"card_code" NOT ILIKE 'K%'`,
  ]

  switch (role) {
    case 'admin':
      break

    case 'sales_admin':
      if (slpCode == null) return []

      conditions.push(
        Prisma.sql`"slp_code" = ${slpCode}`,
      )
      break

    case 'customer':
      if (customerId == null) return []

      conditions.push(
        Prisma.sql`id = ${BigInt(String(customerId))}`,
      )
      break

    default:
      return []
  }

  return prisma.$queryRaw<CustomerSuggestion[]>`
    SELECT
      id::text AS id,
      "card_code" AS "CardCode",
      "card_name" AS "CardName",
      ${search.score} AS score

    FROM customers

    WHERE ${Prisma.join(conditions, ' AND ')}
      AND ${search.fuzzyWhere}

    ORDER BY
      score DESC,
      "card_name" ASC,
      customers.id ASC

    LIMIT ${limit}
  `
}