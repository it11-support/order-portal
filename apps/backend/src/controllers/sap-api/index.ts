import { AuthenticatedRequest } from '@/auth'
import { actorOf, targetCustomer } from '@/services'
import { getSapInventoryHealth, getSapPrice, getSapStock } from '@/services/sap-api'
import type { RequestHandler } from 'express'

export const checkPrice: RequestHandler = async (req, res) => {
  const { cardcode, itemcode } = req.query

  if (
    typeof cardcode !== 'string' ||
    typeof itemcode !== 'string' ||
    !cardcode.trim() ||
    !itemcode.trim()
  ) {
    res.status(400).json({
      message: 'cardcode dan itemcode wajib diisi',
    })
    return
  }

  const authReq = req as AuthenticatedRequest
  const actor = actorOf(authReq)

  if (!actor) {
    res.status(403).json({
      message: 'Akses ditolak',
    })
    return
  }

  const customer = await targetCustomer(authReq, actor, {
    cardCode: cardcode.trim(),
  })

  if ('error' in customer) {
    res.status(403).json({
      message: customer.error,
    })
    return
  }

  if (
    !customer.CardCode ||
    customer.CardCode !== cardcode.trim()
  ) {
    res.status(403).json({
      message: 'Akses pelanggan ditolak',
    })
    return
  }

  const data = await getSapPrice(
    customer.CardCode,
    itemcode.trim(),
  )

  res.json(data)
}

export const checkStock: RequestHandler = async (req, res) => {
  const { itemcode } = req.query

  if (typeof itemcode !== 'string') {
    res.status(400).json({
      message: 'itemcode wajib diisi',
    })
    return
  }

  const data = await getSapStock(itemcode)

  res.json(data)
}


export const checkInventoryHelah: RequestHandler = async (req, res) => {

  const data = await getSapInventoryHealth()

  res.json(data)
}
