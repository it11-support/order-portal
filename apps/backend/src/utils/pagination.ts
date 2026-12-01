export const parsePagination = (
  pageValue: unknown,
  pageSizeValue: unknown,
  defaultPageSize = 20,
  maxPageSize = 100,
) => {
  const page = Math.max(
    parseInt(String(pageValue ?? ''), 10) || 1,
    1,
  )

  const pageSize = Math.min(
    Math.max(
      parseInt(String(pageSizeValue ?? ''), 10) || defaultPageSize,
      1,
    ),
    maxPageSize,
  )

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  }
}