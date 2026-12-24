import { parseQuantity } from '@/services'
import { isRecord, parseItemCode } from '@/utils'
import type { OrderChannel } from '@repo/shared'

type RequestStatus = 'draft' | 'pending'

export type CreateRequestInput = {
  channel?: OrderChannel
  items: {
    itemCode: string
    qty: number
    price?: number
    discountApplied?: number
  }[]
  notes: string
  priceAccepted: boolean
  status: RequestStatus
}

type ValidationResult =
  | { ok: true; data: CreateRequestInput }
  | { ok: false; message: string }

const invalid = (message: string) => ({
  ok: false as const,
  message,
})

const validateFields = (
  input: Record<string, unknown>,
): string | null => {
  const {
    items,
    notes = '',
    priceAccepted = false,
    status,
  } = input

  const validItems =
    Array.isArray(items) &&
    items.length >= 1 &&
    items.length <= 200

  const validNotes =
    typeof notes === 'string' &&
    notes.length <= 5000

  const validStatus =
    status === undefined ||
    status === 'draft' ||
    status === 'pending'

  if (
    !validItems ||
    !validNotes ||
    typeof priceAccepted !== 'boolean' ||
    !validStatus
  ) {
    return 'Permintaan tidak valid.'
  }

  return null
}

const normalizeItems = (
  items: unknown[],
):
  | { ok: true; data: CreateRequestInput['items'] }
  | { ok: false; message: string } => {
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

    if (qty === null) {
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

    if (
      discountApplied !== undefined &&
      (
        typeof discountApplied !== 'number' ||
        !Number.isFinite(discountApplied) ||
        discountApplied > 100
      )
    ) {
      return invalid('Persentase diskon tidak valid.')
    }

    codes.add(itemCode)

    normalized.push({
      itemCode,
      qty,
      ...(price !== undefined ? { price } : {}),
      ...(discountApplied !== undefined
        ? { discountApplied }
        : {}),
    })
  }

  return {
    ok: true,
    data: normalized,
  }
}

export const validateRequestInput = (
  body: unknown,
): ValidationResult => {
  const input = isRecord(body) ? body : {}

  const error = validateFields(input)

  if (error) {
    return invalid(error)
  }

  const normalized = normalizeItems(
    input.items as unknown[],
  )

  if (!normalized.ok) {
    return invalid(normalized.message)
  }

  const channel = input.channel

  if (
    channel !== undefined &&
    channel !== 'portal' &&
    channel !== 'saleshub'
  ) {
    return invalid('Channel tidak valid.')
  }


  return {
    ok: true,
    data: {
      channel,
      items: normalized.data,
      notes: (input.notes as string | undefined) ?? '',
      priceAccepted:
        (input.priceAccepted as boolean | undefined) ?? false,
      status: input.status === 'draft' ? 'draft' : 'pending',
    },
  }
}