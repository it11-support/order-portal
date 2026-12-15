const parseSapCode = (value: unknown): string | null => {
  if (typeof value !== 'string') return null

  const code = value.trim()

  return code.length > 0 ? code : null
}

export const parseItemCode = parseSapCode
export const parseCardCode = parseSapCode