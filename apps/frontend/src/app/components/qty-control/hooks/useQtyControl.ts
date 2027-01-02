import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Product } from '@repo/shared'
import useSWR from 'swr'

import { useAuth, useCart } from '@contexts'
import { swrFetcher } from '@lib'
import { QtyControlProps, SapPayload, DiscountInputMode } from '../types'

const getSapPayload = (response: unknown): SapPayload => {
  if (!response || typeof response !== 'object' || Array.isArray(response)) {
    return {}
  }

  const result = response as SapPayload
  const data = result.data

  return data && typeof data === 'object' && !Array.isArray(data) ? (data as SapPayload) : result
}

export const useQtyControl = ({
  product,
  cardcode,
  qty: propsQty,
  onQtyChange: propsOnQtyChange,
  onIncrease: propsOnIncrease,
  onDecrease: propsOnDecrease,
  onRemove: propsOnRemove,
  onAdd: propsOnAdd,
  listMode = false,
  disabled = false,
  openRequest = 0,
  onDialogClose,
}: QtyControlProps) => {
  const { user: currentUser, isCustomer } = useAuth()

  const canEditDiscount =
    currentUser?.role?.name === 'admin' ||
    currentUser?.role?.name === 'sales_admin'

  const {
    onQtyChange: ctxOnQtyChange,
    increase: ctxIncrease,
    decrease: ctxDecrease,
    getQty: ctxGetQty,
    remove: ctxRemove,
  } = useCart()

  const customer = currentUser?.customer

  const creditLimit = Number(customer?.creditLimit ?? 0)
  const balance = Number(customer?.balance ?? 0)
  const remainingCredit = creditLimit - balance

  // const isOverCredit = creditLimit > 0 && remainingCredit < 0

  const salesUnit = product.salesUnit || 'PCS'
  const purchaseUnit = product.purchaseUnit
  const purchasePackSize = Number(product.purchasePackSize ?? 1)

  const qty = propsQty ?? ctxGetQty(product.itemCode)

  const onQtyChange =
    propsOnQtyChange ?? ((_itemCode: string, value: number) => ctxOnQtyChange(product, value))

  const onIncrease = propsOnIncrease ?? ctxIncrease
  const onDecrease = propsOnDecrease ?? ctxDecrease
  const onRemove = propsOnRemove ?? ctxRemove

  const isActualPrice = product.priceSource === 'actual'
  const hasPrice =
    product.finalPrice != null &&
    Number.isFinite(Number(product.finalPrice)) &&
    Number(product.finalPrice) > 0

  const customerCardCode = customer?.CardCode ?? null

  const targetCardCode = cardcode || customerCardCode

  const [showCreditModal, setShowCreditModal] = useState(false)

  const [showPriceConfirm, setShowPriceConfirm] = useState(false)

  const [showQtyDialog, setShowQtyDialog] = useState(false)

  const [selectedUnit, setSelectedUnit] = useState<'salesUnit' | 'purchaseUnit'>('salesUnit')

  const [dialogQty, setDialogQty] = useState('1')

  const [localIsEditing, setLocalIsEditing] = useState(false)
  const [draftDiscount, setDraftDiscount] =
    useState<number | undefined>(undefined)

  const [showDiscountEditor, setShowDiscountEditor] =
    useState(false)
  const editing = propsQty != null ? false : localIsEditing

  const [inputValue, setInputValue] = useState(String(qty))
  const [discountInputMode, setDiscountInputMode] =
    useState<DiscountInputMode>('percent')

  const [discountInput, setDiscountInput] = useState('')

  const [discountOverride, setDiscountOverride] =
    useState<number | undefined>(undefined)

  const [showInquiry, setShowInquiry] = useState(false)

  const handleOpenInquiry = () => {
    setShowPriceConfirm(false)
    setShowInquiry(true)
  }

  const handleCloseInquiry = () => {
    setShowInquiry(false)
  }

  const dialogUnitRef = useRef<HTMLSelectElement>(null)
  const handledOpenRequest = useRef(0)

  const canConvert =
    Boolean(purchaseUnit) &&
    purchaseUnit !== salesUnit &&
    Number.isFinite(purchasePackSize) &&
    purchasePackSize > 0

  const dialogQuantity = Number(dialogQty)

  const validDialogQty =
    /^\d+$/.test(dialogQty) && Number.isSafeInteger(dialogQuantity) && dialogQuantity > 0

  const conversionFactor = selectedUnit === 'purchaseUnit' && canConvert ? purchasePackSize : 1

  const convertedQty = validDialogQty ? dialogQuantity * conversionFactor : 0

  const validConvertedQty = validDialogQty && Number.isSafeInteger(convertedQty) && convertedQty > 0

  const sapEnabled = showQtyDialog && Boolean(targetCardCode) && Boolean(product.itemCode)

  const {
    data: stockData,
    error: stockError,
    isLoading: stockLoading,
  } = useSWR<unknown>(
    sapEnabled ? `/sap/stock?itemcode=${encodeURIComponent(product.itemCode)}` : null,
    swrFetcher,
    {
      revalidateOnMount: true,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: true,
      keepPreviousData: false,
      dedupingInterval: 0,
    },
  )

  const {
    data: priceData,
    error: priceError,
    isLoading: priceLoading,
  } = useSWR<unknown>(
    sapEnabled && targetCardCode
      ? `/sap/price?cardcode=${encodeURIComponent(targetCardCode)}&itemcode=${encodeURIComponent(product.itemCode)}`
      : null,
    swrFetcher,
    {
      revalidateOnMount: true,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      revalidateIfStale: true,
      keepPreviousData: false,
      dedupingInterval: 0,
    },
  )

  const stockPayload = getSapPayload(stockData)
  const pricePayload = getSapPayload(priceData)

  const rawStock = stockPayload.Available ?? stockPayload.available

  const parsedStock = rawStock == null || rawStock === '' ? NaN : Number(rawStock)

  const parseNumber = (value: unknown): number | null => {
    if (typeof value !== 'number' && typeof value !== 'string') return null
    if (typeof value === 'string' && value.trim() === '') return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }

  const parsedPrice = parseNumber(
    pricePayload.price ?? pricePayload.Price ?? pricePayload.actualPrice ?? pricePayload.ActualPrice,
  )
  const parsedFinalPrice = parseNumber(pricePayload.finalPrice)

  const stockChecked = sapEnabled && Boolean(stockData) && Number.isFinite(parsedStock)
  const priceChecked =
    sapEnabled && Boolean(priceData) &&
    parsedPrice !== null && parsedPrice > 0 &&
    parsedFinalPrice !== null && parsedFinalPrice > 0

  const sapPrice = priceChecked ? parsedPrice : null
  const sapFinalPrice = priceChecked ? parsedFinalPrice : null
  const discountPercent = parseNumber(pricePayload.discount ?? product.discountApplied) ?? 0
  const vatRate = parseNumber(pricePayload.vatRate ?? pricePayload.vatPercent)
  const vatGroup = pricePayload.vatGroup ?? product.vatGroup ?? null
  const currency = pricePayload.currency ?? product.currency ?? null
  const isRupiah = ['IDR', 'RP'].includes(currency?.toUpperCase() ?? '')
  const basePrice = parseNumber(pricePayload.base) ?? (
    sapPrice !== null && discountPercent < 100
      ? sapPrice / (1 - discountPercent / 100)
      : null
  )
  const activeDiscount = showDiscountEditor ? draftDiscount : discountOverride
  const effectiveDiscount = (canEditDiscount ? activeDiscount : undefined) ?? discountPercent
  const hasManualDiscount = canEditDiscount && activeDiscount !== undefined
  const netPrice = hasManualDiscount
    ? basePrice !== null && basePrice > 0
      ? Number((basePrice * (1 - effectiveDiscount / 100)).toFixed(6))
      : null
    : sapPrice
  const grossPreview = netPrice !== null && vatRate !== null && vatRate >= 0
    ? netPrice * (1 + vatRate / 100)
    : null
  const finalPrice = hasManualDiscount
    ? grossPreview === null ? null : isRupiah ? Math.round(grossPreview) : Number(grossPreview.toFixed(6))
    : sapFinalPrice
  const validDiscount = !canEditDiscount || (
    activeDiscount === undefined
      ? discountInput.trim() === ''
      : Number.isFinite(activeDiscount) && activeDiscount <= 100 &&
      basePrice !== null && basePrice > 0 && vatRate !== null && vatRate >= 0
  )
  const sapChecking = sapEnabled && (stockLoading || priceLoading)

  const sapCheckError = !showQtyDialog
    ? ''
    : !targetCardCode
      ? 'CardCode customer tidak tersedia.'
      : stockError
        ? 'Gagal memeriksa stok SAP.'
        : priceError
          ? 'Gagal memeriksa harga SAP.'
          : stockData && !stockChecked
            ? 'Respons stok SAP tidak valid.'
            : priceData && !priceChecked
              ? 'Respons harga SAP tidak memuat harga yang valid.'
              : ''

  const closeDialog = useCallback(() => {
    setShowQtyDialog(false)
    setShowPriceConfirm(false)
    onDialogClose?.()
  }, [onDialogClose])

  const resetDiscount = useCallback(() => {
    setDiscountInputMode('percent')
    setDiscountInput('')
    setDiscountOverride(undefined)
    setDraftDiscount(undefined)
    setShowDiscountEditor(false)
  }, [])

  const handleOpenDiscount = () => {
    if (!canEditDiscount) return

    setDraftDiscount(discountOverride)
    setDiscountInputMode('percent')
    setDiscountInput(
      discountOverride !== undefined
        ? String(discountOverride)
        : ''
    )
    setShowDiscountEditor(true)
  }

  const handleCancelDiscount = () => {
    setDraftDiscount(discountOverride)
    setDiscountInputMode('percent')
    setDiscountInput(
      discountOverride !== undefined
        ? String(discountOverride)
        : ''
    )
    setShowDiscountEditor(false)
  }

  const handleApplyDiscount = () => {
    if (!canEditDiscount || !validDiscount) return

    setDiscountOverride(draftDiscount)
    setShowDiscountEditor(false)
  }

  const handleResetDiscount = () => {
    setDraftDiscount(undefined)
    setDiscountInput('')
    setDiscountInputMode('percent')
  }

  const resetDialog = useCallback(() => {
    const currentQty = Number(qty ?? 0)

    const usePurchaseUnit =
      canConvert &&
      currentQty > 0 &&
      currentQty % purchasePackSize === 0

    if (usePurchaseUnit) {
      setSelectedUnit('purchaseUnit')
      setDialogQty(String(currentQty / purchasePackSize))
    } else {
      setSelectedUnit('salesUnit')
      setDialogQty(String(Math.max(1, currentQty)))
    }

    resetDiscount()
  }, [qty, canConvert, purchasePackSize, resetDiscount])

  const handleAdd = useCallback(() => {
    resetDialog()

    if (isActualPrice && hasPrice) {
      setShowQtyDialog(true)
      return
    }

    setShowPriceConfirm(true)
  }, [isActualPrice, hasPrice, resetDialog])

  const handleAcceptPrice = () => {
    // if (isOverCredit) {
    //   setShowPriceConfirm(false)
    //   setShowCreditModal(true)
    //   return
    // }

    if (!hasPrice && !targetCardCode) return

    setShowPriceConfirm(false)
    resetDialog()
    setShowQtyDialog(true)
  }



  const handleDiscountInputChange = (value: string) => {
    if (!canEditDiscount) return

    setDiscountInput(value)

    if (value.trim() === '') {
      setDraftDiscount(undefined)
      return
    }

    const parsed = Number(value)

    if (!Number.isFinite(parsed)) {
      setDraftDiscount(undefined)
      return
    }

    if (discountInputMode === 'percent') {
      setDraftDiscount(parsed)
      return
    }

    if (
      basePrice === null ||
      basePrice <= 0 ||
      parsed < 0
    ) {
      setDraftDiscount(undefined)
      return
    }

    const discount = ((basePrice - parsed) / basePrice) * 100

    setDraftDiscount(Number(discount.toFixed(6)))
  }


  const handleDiscountModeChange = (
    mode: DiscountInputMode,
  ) => {
    if (!canEditDiscount) return
    if (mode === discountInputMode) return

    setDiscountInputMode(mode)

    if (draftDiscount === undefined) {
      setDiscountInput('')
      return
    }

    if (mode === 'percent') {
      setDiscountInput(String(draftDiscount))
      return
    }

    if (netPrice !== null) {
      setDiscountInput(
        String(Number(netPrice.toFixed(2)))
      )
    }
  }

  const handleConfirmQty = () => {
    if (
      showDiscountEditor || !validConvertedQty || !validDiscount || disabled ||
      sapChecking || !stockChecked || !priceChecked ||
      netPrice === null || !Number.isFinite(netPrice) || netPrice < 0 ||
      finalPrice === null || !Number.isFinite(finalPrice) || finalPrice < 0
    ) return

    const pricedProduct: Product = {
      ...product,
      price: netPrice,
      finalPrice,
      vatRate,
      vatGroup,
      currency,
      discountApplied: effectiveDiscount,
    }

    if (propsOnAdd) {
      propsOnAdd(pricedProduct, convertedQty, canEditDiscount ? discountOverride : undefined)
    } else if (propsOnQtyChange) {
      propsOnQtyChange(product.itemCode, convertedQty)
    } else {
      ctxOnQtyChange(pricedProduct, convertedQty, true)
    }

    closeDialog()
  }

  const handleQtyChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    setInputValue(value)

    if (value === '') return

    const newQty = Number(value)

    if (!Number.isNaN(newQty) && newQty >= 0) {
      onQtyChange(product.itemCode, newQty)
    }
  }

  const handleBlur = () => {
    // if (isOverCredit) {
    //   setLocalIsEditing(false)
    //   setInputValue(String(qty))
    //   return
    // }

    setLocalIsEditing(false)

    const newQty = Number(inputValue)

    if (inputValue === '' || Number.isNaN(newQty) || newQty <= 0) {
      onRemove(product.itemCode)
      return
    }

    onQtyChange(product.itemCode, newQty)
  }

  const handleDecrease = () => {
    // if (isOverCredit) {
    //   setShowCreditModal(true)
    //   return
    // }

    onDecrease(product)
  }

  const handleIncrease = () => {
    // if (isOverCredit) {
    //   setShowCreditModal(true)
    //   return
    // }

    onIncrease(product)
  }

  const handleDialogQtyChange = (value: string) => {
    if (/^\d*$/.test(value)) {
      setDialogQty(value)
    }
  }

  const handleDialogUnitChange = (value: string) => {
    if (value !== 'salesUnit' && value !== 'purchaseUnit') {
      return
    }

    if (value === selectedUnit) return

    if (value === 'purchaseUnit' && !canConvert) return

    const currentQty = convertedQty

    const nextFactor =
      value === 'purchaseUnit' ? purchasePackSize : 1

    const nextQty = Math.max(
      1,
      Math.ceil(currentQty / nextFactor),
    )

    setSelectedUnit(value)
    setDialogQty(String(nextQty))
  }
  const decreaseDialogQty = () => {
    setDialogQty(String(Math.max(1, (validDialogQty ? dialogQuantity : 1) - 1)))
  }

  const increaseDialogQty = () => {
    setDialogQty(String((validDialogQty ? dialogQuantity : 0) + 1))
  }

  useEffect(() => {
    if (!showQtyDialog) return

    dialogUnitRef.current?.focus()
  }, [showQtyDialog])

  useEffect(() => {
    if (!editing) {
      setInputValue(String(qty))
    }
  }, [qty, editing])

  useEffect(() => {
    if (openRequest <= 0 || handledOpenRequest.current === openRequest) {
      return
    }

    handledOpenRequest.current = openRequest
    handleAdd()
  }, [openRequest, handleAdd])

  return {
    // Product
    product,
    listMode,
    disabled,
    isCustomer,

    // Quantity
    qty,
    inputValue,
    editing,
    setLocalIsEditing,
    handleQtyChange,
    handleBlur,
    handleIncrease,
    handleDecrease,
    onRemove,

    // Credit
    creditLimit,
    balance,
    remainingCredit,
    // isOverCredit,
    showCreditModal,
    setShowCreditModal,

    // Dialogs
    showPriceConfirm,
    showQtyDialog,
    closeDialog,
    handleAdd,
    handleAcceptPrice,
    handleConfirmQty,
    // Units
    salesUnit,
    purchaseUnit,
    purchasePackSize,
    selectedUnit,
    dialogQty,
    dialogQuantity,
    dialogUnitRef,
    canConvert,
    convertedQty,
    validDialogQty,
    validConvertedQty,
    handleDialogQtyChange,
    handleDialogUnitChange,
    decreaseDialogQty,
    increaseDialogQty,

    // Pricing
    isActualPrice,
    hasPrice,
    sapPrice,
    sapFinalPrice,
    netPrice,
    vatRate,

    // Discount
    canEditDiscount,
    showDiscountEditor,
    discountInputMode,
    discountInput,
    discountOverride,
    draftDiscount,
    effectiveDiscount,
    basePrice,
    finalPrice,
    validDiscount,
    handleDiscountModeChange,
    handleDiscountInputChange,
    handleOpenDiscount,
    handleCancelDiscount,
    handleApplyDiscount,
    handleResetDiscount,
    // SAP
    sapChecking,
    sapCheckError,
    stockChecked,
    priceChecked,
    showInquiry,
    handleOpenInquiry,
    handleCloseInquiry,
  }
}
