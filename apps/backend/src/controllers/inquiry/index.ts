import type { Response } from 'express'
import type {
  CreateInquiryInput,
  RespondInquiryInput,
  InquiryListQuery,
  InquiryStatus,
  CreateInquiryMessageInput,
  CreateInquiryMessageItemInput,
} from '@repo/shared'

import type { AuthenticatedRequest } from '@auth'
import { inquiryService } from '@/services'

const VALID_STATUSES: InquiryStatus[] = [
  'pending',
  'responded',
  'closed',
  'cancelled',
]

const parseId = (value: unknown): bigint | null => {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    return null
  }

  const id = BigInt(value)

  return id <= 9223372036854775807n ? id : null
}

const isPositiveNumber = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value > 0

const isObject = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value)

const getString = (value: unknown): string | undefined =>
  typeof value === 'string'
    ? value.trim() || undefined
    : undefined

const isOptionalString = (
  value: unknown,
  maxLength: number,
) =>
  value == null ||
  (typeof value === 'string' && value.length <= maxLength)

const parsePositiveInt = (
  value: unknown,
  fallback: number,
) => {
  const parsed = Number(value)

  return Number.isSafeInteger(parsed) && parsed > 0
    ? parsed
    : fallback
}

const handleError = (res: Response, error: unknown) => {
  if (error instanceof inquiryService.InquiryError) {
    return res.status(error.statusCode).json({
      message: error.message,
    })
  }

  console.error('[Inquiry]', error)

  return res.status(500).json({
    message: 'Terjadi kesalahan pada server',
  })
}

// ========================================
// CREATE INQUIRY
// ========================================

export const createInquiry = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    if (!isObject(req.body)) {
      return res.status(400).json({
        message: 'Payload tidak valid',
      })
    }

    const notes = getString(req.body.notes)
    const items = req.body.items ?? []

    if (!notes || notes.length > 2000) {
      return res.status(400).json({
        message: 'Catatan wajib diisi, maksimal 2000 karakter',
      })
    }

    if (!Array.isArray(items) || items.length > 50) {
      return res.status(400).json({
        message: 'Produk tidak valid atau melebihi batas',
      })
    }

    for (const item of items) {
      if (!isObject(item)) {
        return res.status(400).json({
          message: 'Data produk tidak valid',
        })
      }

      const itemCode = getString(item.itemCode)

      if (!itemCode || itemCode.length > 50) {
        return res.status(400).json({
          message: 'Kode produk tidak valid',
        })
      }

      if (
        item.quantity != null &&
        !isPositiveNumber(item.quantity)
      ) {
        return res.status(400).json({
          message: `Quantity produk ${itemCode} tidak valid`,
        })
      }

      if (
        item.requestedPrice != null &&
        !isPositiveNumber(item.requestedPrice)
      ) {
        return res.status(400).json({
          message: `Harga permintaan ${itemCode} tidak valid`,
        })
      }

      if (
        !isOptionalString(item.unit, 30) ||
        !isOptionalString(item.notes, 1000)
      ) {
        return res.status(400).json({
          message: `Unit atau catatan ${itemCode} tidak valid`,
        })
      }
    }

    const payload: CreateInquiryInput = {
      notes,
      items: items.map((item) => ({
        itemCode: item.itemCode.trim(),
        quantity: item.quantity ?? null,
        unit: getString(item.unit) ?? null,
        requestedPrice: item.requestedPrice ?? null,
        notes: getString(item.notes) ?? null,
      })),
    }

    const data = await inquiryService.createInquiry(
      req.user,
      payload,
    )

    return res.status(201).json({
      message: 'Inquiry berhasil dikirim',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

// ========================================
// GET INQUIRIES
// ========================================

export const getInquiries = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const status = getString(req.query.status)

    if (
      status &&
      !VALID_STATUSES.includes(status as InquiryStatus)
    ) {
      return res.status(400).json({
        message: 'Status inquiry tidak valid',
      })
    }

    const customerId = req.query.customerId

    if (
      customerId != null &&
      (
        typeof customerId !== 'string' ||
        !/^[1-9]\d*$/.test(customerId) ||
        !Number.isSafeInteger(Number(customerId))
      )
    ) {
      return res.status(400).json({
        message: 'Customer ID tidak valid',
      })
    }

    const query: InquiryListQuery = {
      search: getString(req.query.search),
      status: status as InquiryStatus | undefined,

      customerId:
        customerId != null
          ? Number(customerId)
          : undefined,

      salesPersonId: getString(req.query.salesPersonId),

      dateFrom: getString(req.query.dateFrom),
      dateTo: getString(req.query.dateTo),

      page: parsePositiveInt(req.query.page, 1),

      pageSize: Math.min(
        100,
        parsePositiveInt(req.query.pageSize, 20),
      ),
    }

    const result = await inquiryService.getInquiries(
      req.user,
      query,
    )

    return res.status(200).json(result)
  } catch (error) {
    return handleError(res, error)
  }
}

// ========================================
// GET INQUIRY DETAIL
// ========================================

export const getInquiryById = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const id = parseId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Inquiry ID tidak valid',
      })
    }

    const data = await inquiryService.getInquiryById(
      req.user,
      id,
    )

    return res.status(200).json({ data })
  } catch (error) {
    return handleError(res, error)
  }
}

// ========================================
// RESPOND INQUIRY
// ========================================

export const respondInquiry = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const id = parseId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Inquiry ID tidak valid',
      })
    }

    if (!isObject(req.body)) {
      return res.status(400).json({
        message: 'Payload tidak valid',
      })
    }

    if (!isOptionalString(req.body.salesNotes, 2000)) {
      return res.status(400).json({
        message: 'Catatan sales tidak valid',
      })
    }

    const salesNotes = getString(req.body.salesNotes)
    const items = req.body.items ?? []

    if (!Array.isArray(items) || items.length > 50) {
      return res.status(400).json({
        message: 'Data penawaran tidak valid',
      })
    }

    const itemIds = new Set<string>()

    for (const item of items) {
      if (!isObject(item) || parseId(item.id) === null) {
        return res.status(400).json({
          message: 'Inquiry item ID tidak valid',
        })
      }

      const itemId = item.id as string

      if (itemIds.has(itemId)) {
        return res.status(400).json({
          message: 'Inquiry item duplikat',
        })
      }

      itemIds.add(itemId)

      if (
        item.offeredPrice !== null &&
        !isPositiveNumber(item.offeredPrice)
      ) {
        return res.status(400).json({
          message: 'Harga penawaran tidak valid',
        })
      }
    }

    const hasOfferedPrice = items.some(
      (item) => item.offeredPrice != null,
    )

    if (!salesNotes && !hasOfferedPrice) {
      return res.status(400).json({
        message: 'Catatan atau harga penawaran wajib diisi',
      })
    }

    const payload: RespondInquiryInput = {
      salesNotes: salesNotes ?? null,
      items: items.map((item) => ({
        id: item.id,
        offeredPrice: item.offeredPrice,
      })),
    }

    const data = await inquiryService.respondInquiry(
      req.user,
      id,
      payload,
    )

    return res.status(200).json({
      message: 'Respons inquiry berhasil dikirim',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

// ========================================
// CLOSE INQUIRY
// ========================================

export const closeInquiry = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const id = parseId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Inquiry ID tidak valid',
      })
    }

    const data = await inquiryService.closeInquiry(
      req.user,
      id,
    )

    return res.status(200).json({
      message: 'Inquiry berhasil diselesaikan',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

// ========================================
// CANCEL INQUIRY
// ========================================

export const cancelInquiry = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const id = parseId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Inquiry ID tidak valid',
      })
    }

    const data = await inquiryService.cancelInquiry(
      req.user,
      id,
    )

    return res.status(200).json({
      message: 'Inquiry berhasil dibatalkan',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}


export const getInquiryMessages = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const id = parseId(req.params.id)

    if (id === null || id === undefined) {
      return res.status(400).json({
        message: 'ID inquiry tidak valid',
      })
    }

    const result = await inquiryService.getInquiryMessages(
      req.user,
      id,
    )

    return res.json(result)
  } catch (error) {
    if (error instanceof inquiryService.InquiryError) {
      return res.status(error.statusCode).json({
        message: error.message,
      })
    }

    console.error('[getInquiryMessages]', error)

    return res.status(500).json({
      message: 'Gagal mengambil pesan inquiry',
    })
  }
}

const parseInquiryMessageItems = (
  value: unknown,
): CreateInquiryMessageItemInput[] => {
  if (value === undefined) return []

  if (!Array.isArray(value) || value.length > 50) {
    throw new inquiryService.InquiryError(
      400,
      'Items harus berupa array dengan maksimal 50 produk',
    )
  }

  const usedIds = new Set<string>()

  return value.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new inquiryService.InquiryError(
        400,
        'Detail produk tidak valid',
      )
    }

    const id = parseId(item.inquiryItemId)

    if (id == null) {
      throw new inquiryService.InquiryError(
        400,
        'ID produk inquiry tidak valid',
      )
    }

    const inquiryItemId = String(id)

    if (usedIds.has(inquiryItemId)) {
      throw new inquiryService.InquiryError(
        400,
        'Produk duplikat dalam satu pesan',
      )
    }

    usedIds.add(inquiryItemId)

    const requestedPrice = item.requestedPrice ?? null
    const offeredPrice = item.offeredPrice ?? null
    const quantity = item.quantity ?? null

    if (
      requestedPrice != null &&
      (
        typeof requestedPrice !== 'number' ||
        !Number.isFinite(requestedPrice) ||
        requestedPrice < 0 ||
        requestedPrice >= 1e13
      )
    ) {
      throw new inquiryService.InquiryError(
        400,
        'Harga permintaan tidak valid',
      )
    }

    if (
      offeredPrice != null &&
      (
        typeof offeredPrice !== 'number' ||
        !Number.isFinite(offeredPrice) ||
        offeredPrice < 0 ||
        offeredPrice >= 1e13
      )
    ) {
      throw new inquiryService.InquiryError(
        400,
        'Harga penawaran tidak valid',
      )
    }

    if (
      quantity != null &&
      (
        typeof quantity !== 'number' ||
        !Number.isFinite(quantity) ||
        quantity < 0.000001 ||
        quantity >= 1e13
      )
    ) {
      throw new inquiryService.InquiryError(
        400,
        'Quantity tidak valid',
      )
    }

    if (
      requestedPrice == null &&
      offeredPrice == null &&
      quantity == null
    ) {
      throw new inquiryService.InquiryError(
        400,
        'Detail produk dalam pesan tidak boleh kosong',
      )
    }

    return {
      inquiryItemId,
      requestedPrice,
      offeredPrice,
      quantity,
    }
  })
}

export const addInquiryMessage = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized',
      })
    }

    const id = parseId(req.params.id)

    if (id == null) {
      return res.status(400).json({
        message: 'ID inquiry tidak valid',
      })
    }

    const message = req.body?.message

    if (
      typeof message !== 'string' ||
      !message.trim() ||
      message.trim().length > 2000
    ) {
      return res.status(400).json({
        message: 'Pesan harus berisi 1–2000 karakter',
      })
    }

    const items = parseInquiryMessageItems(
      req.body?.items,
    )

    const input: CreateInquiryMessageInput = {
      message: message.trim(),
      items,
    }

    const data = await inquiryService.addInquiryMessage(
      req.user,
      id,
      input,
    )

    return res.status(201).json({
      message: 'Pesan berhasil dikirim',
      data,
    })
  } catch (error) {
    if (error instanceof inquiryService.InquiryError) {
      return res.status(error.statusCode).json({
        message: error.message,
      })
    }

    console.error('[addInquiryMessage]', error)

    return res.status(500).json({
      message: 'Gagal mengirim pesan inquiry',
    })
  }
}