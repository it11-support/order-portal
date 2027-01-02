export const getDateKey = (value: string) => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

export const formatDateLabel = (value: string) => {
  const date = new Date(value)

  if (getDateKey(value) === getDateKey(new Date().toISOString())) {
    return 'Hari ini'
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Makassar',
  }).format(date)
}

export const formatQuantity = (value: number) => {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 6,
  }).format(value)
}

export const getErrorMessage = (error: unknown): string => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  ) {
    const response = error.response

    if (
      typeof response === 'object' &&
      response !== null &&
      'data' in response
    ) {
      const data = response.data

      if (
        typeof data === 'object' &&
        data !== null &&
        'message' in data &&
        typeof data.message === 'string'
      ) {
        return data.message
      }
    }
  }

  return 'Gagal mengirim inquiry. Silakan coba lagi.'
}