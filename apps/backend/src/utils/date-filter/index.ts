export const parseDateRange = (from: unknown, to: unknown) => {
  const parseDate = (value: unknown): Date | undefined => {
    if (value === undefined || value === '') return undefined

    if (
      typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
      throw new Error('Format tanggal tidak valid')
    }

    const date = new Date(`${value}T00:00:00.000+08:00`)

    if (
      Number.isNaN(date.getTime()) ||
      new Date(date.getTime() + 8 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10) !== value
    ) {
      throw new Error('Tanggal tidak valid')
    }

    return date
  }

  const start = parseDate(from)
  const end = parseDate(to)

  if (start && end && start > end) {
    throw new Error('Rentang tanggal tidak valid')
  }

  if (!start && !end) return undefined

  return {
    ...(start && { gte: start }),
    ...(end && {
      lt: new Date(end.getTime() + 24 * 60 * 60 * 1000),
    }),
  }
}