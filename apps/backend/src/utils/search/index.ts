import { Prisma } from "@/generated/prisma/client"

type SearchOptions = {
  keyword: string
  fields: readonly string[]
  fuzzyFields?: readonly string[]
  minLength?: number
  threshold?: number
}

type SearchFallbackOptions<T, S = T> = {
  keyword: string
  search: () => Promise<T[]>
  suggest: () => Promise<S[]>
  minLength?: number
}

const column = (field: string): Prisma.Sql => {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field)) {
    throw new Error(`Invalid search field: ${field}`)
  }

  return Prisma.raw(`"${field}"`)
}

const escapeLike = (value: string): string =>
  value.replace(/[\\%_]/g, '\\$&')

const or = (conditions: Prisma.Sql[]): Prisma.Sql =>
  conditions.length
    ? Prisma.sql`(${Prisma.join(conditions, ' OR ')})`
    : Prisma.sql`FALSE`

export const normalizeSearch = (keyword: string): string =>
  keyword.trim().replace(/\s+/g, ' ')

export const buildSearch = ({
  keyword,
  fields,
  fuzzyFields = fields,
  minLength = 3,
  threshold = 0.4,
}: SearchOptions) => {
  const search = normalizeSearch(keyword)

  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new Error('Invalid similarity threshold')
  }

  if (!search) {
    return {
      keyword: search,
      enabled: false,
      where: Prisma.sql`TRUE`,
      fuzzyWhere: Prisma.sql`FALSE`,
      score: Prisma.sql`0::real`,
    }
  }

  const pattern = `%${escapeLike(search)}%`

  const where = or(
    fields.map(
      (field) => Prisma.sql`
        ${column(field)} ILIKE ${pattern}
      `,
    ),
  )

  const enabled =
    search.length >= minLength &&
    fuzzyFields.length > 0

  const similarities = enabled
    ? fuzzyFields.map(
      (field) => Prisma.sql`
          COALESCE(
            word_similarity(${search}, ${column(field)}),
            0
          )
        `,
    )
    : []

  const score = similarities.length
    ? Prisma.sql`
        GREATEST(${Prisma.join(similarities)})
      `
    : Prisma.sql`0::real`

  const fuzzyWhere = enabled
    ? Prisma.sql`${score} >= ${threshold}`
    : Prisma.sql`FALSE`

  return {
    keyword: search,
    enabled,
    where,
    fuzzyWhere,
    score,
  }
}


export const searchWithFallback = async <T, S = T>({
  keyword,
  search,
  suggest,
  minLength = 3,
}: SearchFallbackOptions<T, S>): Promise<{
  data: T[]
  suggestions: S[]
}> => {
  const data = await search()

  if (
    data.length > 0 ||
    normalizeSearch(keyword).length < minLength
  ) {
    return {
      data,
      suggestions: [],
    }
  }

  return {
    data,
    suggestions: await suggest(),
  }
}