import { parseQuantity } from '@/services'
import { isRecord, parseItemCode } from '@/utils'

type RequestKind = 'order' | 'quote'
type RequestStatus = 'draft' | 'pending'

export type CreateRequestInput = {
  kind: RequestKind
  items: {
    itemCode: string
    qty?: number
    price?: number
    discountApplied?: number
  }[]
  notes: string
  priceAccepted: boolean
  inquiryId?: string
  status: RequestStatus
}

type ValidationResult = { ok: true; data: CreateRequestInput } | { ok: false; message: string }

const invalid = (message: string) => ({
  ok: false as const,
  message,
})

const validateFields = (input: Record<string, unknown>): string | null => {
  const { kind, items, notes = '', priceAccepted = false, inquiryId, status } = input

  if (status === 'draft' && kind !== 'order') {
    return 'Draft hanya tersedia untuk order.'
  }

  const validKind = kind === 'order' || kind === 'quote'
  const validItems = Array.isArray(items) && items.length >= 1 && items.length <= 200

  const validNotes = typeof notes === 'string' && notes.length <= 5000

  const validStatus = status === undefined || status === 'draft' || status === 'pending'

  const validInquiry = inquiryId == null || typeof inquiryId === 'string'

  if (
    !validKind ||
    !validItems ||
    !validNotes ||
    typeof priceAccepted !== 'boolean' ||
    !validStatus ||
    !validInquiry
  ) {
    return 'Permintaan tidak valid.'
  }

  return null
}


const normalizeItems = (
  items: unknown[],
  kind: 'order' | 'quote',
): {
  ok: true
  data: CreateRequestInput['items']
} | {
  ok: false
  message: string
} => {
  const codes = new Set<string>()
  const normalized: CreateRequestInput['items'] = []

  for (const item of items) {
    if (!isRecord(item)) {
      return invalid('Produk atau jumlah tidak valid.')
    }

    const itemCode = parseItemCode(item.itemCode)

    if (!itemCode) {
      return invalid('Kode produk tidak valid.')
    }

    const qty = parseQuantity(item.qty)

    if (kind === 'order' && qty === null) {
      return invalid('Produk atau jumlah tidak valid.')
    }

    if (codes.has(itemCode)) {
      return invalid('Produk duplikat.')
    }

    const price = item.price

    if (
      price !== undefined &&
      (
        typeof price !== 'number' ||
        !Number.isFinite(price) ||
        price < 0
      )
    ) {
      return invalid('Harga referensi tidak valid.')
    }

    const discountApplied = item.discountApplied

    if (discountApplied !== undefined) {
      if (kind !== 'order') {
        return invalid(
          'Override diskon hanya berlaku untuk pesanan.',
        )
      }

      if (
        typeof discountApplied !== 'number' ||
        !Number.isFinite(discountApplied) ||
        discountApplied > 100
      ) {
        return invalid('Persentase diskon tidak valid.')
      }
    }

    codes.add(itemCode)

    normalized.push({
      itemCode,
      qty:
        kind === 'order'
          ? qty!
          : typeof item.qty === 'number'
            ? item.qty
            : undefined,
      ...(price !== undefined
        ? { price }
        : {}),
      ...(discountApplied !== undefined
        ? { discountApplied }
        : {}),
    })
  }

  return { ok: true, data: normalized }
}


export const validateRequestInput = (body: unknown): ValidationResult => {
  const input = isRecord(body) ? body : {}

  const error = validateFields(input)

  if (error) return invalid(error)

  // validateFields has checked these values at runtime.
  const kind = input.kind as 'order' | 'quote'
  const items = input.items as unknown[]

  const normalized = normalizeItems(items, kind)

  if (!normalized.ok) {
    return invalid(normalized.message)
  }

  return {
    ok: true,
    data: {
      kind,
      items: normalized.data,
      notes: (input.notes as string | undefined) ?? '',
      priceAccepted: (input.priceAccepted as boolean | undefined) ?? false,
      inquiryId: typeof input.inquiryId === 'string' ? input.inquiryId : undefined,
      status: input.status === 'draft' ? 'draft' : 'pending',
    },
  }
}
