import { normalizeItemCode } from "@/utils"

export const parseQuantity = (value: unknown): number | null =>
  typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= 100000
    ? value
    : null

export const hasDuplicateItemCodes = (
  items: { itemCode: string }[],
): boolean => {
  const codes = items.map((item) =>
    normalizeItemCode(item.itemCode),
  )

  return new Set(codes).size !== codes.length
}