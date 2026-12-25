export interface SapInvoiceItem {
  docEntry: number
  docNum: number
  lineNum: number

  itemCode: string | null
  itemName: string

  qty: number
  unit: string | null

  /** Harga satuan sebelum diskon */
  price: number | null

  /** Harga satuan setelah diskon */
  netPrice: number | null

  /** Harga satuan termasuk PPN */
  priceAfterVat: number | null

  /** Persentase diskon item */
  discountApplied: number | null

  /** Subtotal setelah diskon, sebelum PPN */
  lineTotal: number | null

  /** Informasi pajak asli SAP */
  vatGroup: string | null
  vatRate: number | null
  vatAmount: number | null
}

export interface SapInvoice {
  docEntry: number
  docNum: number
  docDate: string
  docTotal: number | null
  docStatus: string
  canceled: string

  items?: SapInvoiceItem[]
}
