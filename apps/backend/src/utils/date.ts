export const localDayRange = (now = new Date()) => {
  const offset = 8 * 60 * 60 * 1000
  const dayMs = 24 * 60 * 60 * 1000

  const start =
    Math.floor((now.getTime() + offset) / dayMs) *
      dayMs -
    offset

  return {
    gte: new Date(start),
    lt: new Date(start + dayMs),
  }
}