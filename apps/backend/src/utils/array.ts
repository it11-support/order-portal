export const unique = <T>(values: Iterable<T>): T[] =>
  [...new Set(values)]

export const uniqueBy = <T, K>(
  values: readonly T[],
  selector: (_value: T) => K,
): T[] => {
  const seen = new Set<K>()

  return values.filter((value) => {
    const key = selector(value)

    if (seen.has(key)) return false

    seen.add(key)
    return true
  })
}