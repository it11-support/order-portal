import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  MessageSquare,
  Send,
  Loader2,
  RefreshCw,
  Tag,
  X,
  Plus,
  Lock,
} from 'lucide-react'

import { useAuth } from '@/app/contexts/authHook'

import type {
  Inquiry,
  InquiryMessage,
  CreateInquiryMessageItemInput,
} from '@repo/shared'

import { InquiryMessageBubble } from './InquiryMessageBubble'
import { useInquiryMessages } from './hooks'
import { formatRupiah } from '@/lib/formatCurrency'

type InquiryThreadProps = {
  inquiry: Inquiry
}

type DraftMessageItem = {
  inquiryItemId: string
  price: string
  quantity: string
}

const getDateKey = (value: string) => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

const formatDateLabel = (value: string) => {
  const date = new Date(value)

  if (
    getDateKey(value) ===
    getDateKey(new Date().toISOString())
  ) {
    return 'Hari ini'
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Makassar',
  }).format(date)
}

export const InquiryThread = ({
  inquiry,
}: InquiryThreadProps) => {
  const { user, isCustomer } = useAuth()

  const {
    messages,
    sendMessage,
    isSending,
    isLoading,
    isValidating,
    error,
    refresh,
  } = useInquiryMessages(inquiry.id)

  const [message, setMessage] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [showPriceEditor, setShowPriceEditor] =
    useState(false)

  const [draftItems, setDraftItems] = useState<
    DraftMessageItem[]
  >([])

  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const shouldScrollRef = useRef(true)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isActive =
    inquiry.status === 'pending' ||
    inquiry.status === 'responded'

  const priceActionLabel = isCustomer
    ? 'Ajukan Harga'
    : 'Penawaran Harga'

  const priceFieldLabel = isCustomer
    ? 'Harga diminta'
    : 'Harga penawaran'

  const inquiryItemMap = useMemo(
    () =>
      new Map(
        inquiry.items.map((item) => [
          item.id,
          item,
        ]),
      ),
    [inquiry.items],
  )

  // ========================================
  // THREAD MESSAGES
  // ========================================

  const threadMessages = useMemo(() => {
    const result: InquiryMessage[] = []

    // Fallback untuk inquiry lama tanpa backfill.
    const hasInitialMessage = messages.some(
      (item) =>
        item.userId === String(inquiry.userId) &&
        new Date(item.createdAt).getTime() ===
          new Date(inquiry.createdAt).getTime() &&
        item.message === inquiry.notes,
    )

    if (
      !isLoading &&
      !error &&
      inquiry.notes?.trim() &&
      !hasInitialMessage
    ) {
      result.push({
        id: `initial-${inquiry.id}`,
        inquiryId: inquiry.id,
        userId: String(inquiry.userId),
        userName:
          inquiry.userName ||
          inquiry.customerName,
        userRole: 'customer',
        message: inquiry.notes,
        createdAt: inquiry.createdAt,
        items: [],
      })
    }

    // Fallback respons dari mekanisme lama.
    const hasLegacyResponse = messages.some(
      (item) =>
        item.userId === String(inquiry.respondedBy) &&
        item.message === inquiry.salesNotes &&
        inquiry.respondedAt != null &&
        new Date(item.createdAt).getTime() ===
          new Date(inquiry.respondedAt).getTime(),
    )

    if (
      !isLoading &&
      !error &&
      inquiry.salesNotes?.trim() &&
      !hasLegacyResponse
    ) {
      result.push({
        id: `response-${inquiry.id}`,
        inquiryId: inquiry.id,
        userId: String(inquiry.respondedBy ?? ''),
        userName: inquiry.salesPersonName,
        userRole: 'sales_admin',
        message: inquiry.salesNotes,
        createdAt:
          inquiry.respondedAt ||
          inquiry.updatedAt,
        items: [],
      })
    }

    result.push(...messages)

    return result.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime(),
    )
  }, [inquiry, messages, isLoading, error])

  // ========================================
  // AUTO SCROLL
  // ========================================

  const handleScroll = () => {
    const element = scrollRef.current

    if (!element) return

    const distance =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight

    shouldScrollRef.current = distance < 120
  }

  const lastMessageId =
    threadMessages[threadMessages.length - 1]?.id

  useEffect(() => {
    if (shouldScrollRef.current) {
      bottomRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'end',
      })
    }
  }, [lastMessageId, threadMessages.length])

  // ========================================
  // PRICE EDITOR
  // ========================================

  const availableItems = inquiry.items.filter(
    (item) =>
      !draftItems.some(
        (draft) =>
          draft.inquiryItemId === item.id,
      ),
  )

  const addDraftItem = (
    inquiryItemId: string,
  ) => {
    if (!inquiryItemMap.has(inquiryItemId)) {
      return
    }

    setDraftItems((current) => {
      if (
        current.some(
          (item) =>
            item.inquiryItemId === inquiryItemId,
        )
      ) {
        return current
      }

      return [
        ...current,
        {
          inquiryItemId,
          price: '',
          quantity: '',
        },
      ]
    })
  }

  const updateDraftItem = (
    inquiryItemId: string,
    field: 'price' | 'quantity',
    value: string,
  ) => {
    setDraftItems((current) =>
      current.map((item) =>
        item.inquiryItemId === inquiryItemId
          ? {
              ...item,
              [field]: value,
            }
          : item,
      ),
    )

    setSubmitError('')
  }

  const removeDraftItem = (
    inquiryItemId: string,
  ) => {
    setDraftItems((current) =>
      current.filter(
        (item) =>
          item.inquiryItemId !== inquiryItemId,
      ),
    )
  }

  const handleOpenPriceEditor = () => {
    setShowPriceEditor(true)

    // Jika hanya satu produk, pilih otomatis.
    if (
      inquiry.items.length === 1 &&
      draftItems.length === 0
    ) {
      addDraftItem(inquiry.items[0].id)
    }
  }

  const handleClosePriceEditor = () => {
    setShowPriceEditor(false)
    setDraftItems([])
    setSubmitError('')
  }

  // ========================================
  // SEND MESSAGE
  // ========================================

  const handleSend = async () => {
    if (!isActive || isSending) return

    setSubmitError('')

    try {
      const items: CreateInquiryMessageItemInput[] =
        draftItems.map((draft) => {
          const product = inquiryItemMap.get(
            draft.inquiryItemId,
          )

          if (!product) {
            throw new Error(
              'Produk inquiry tidak ditemukan',
            )
          }

          const price = draft.price.trim()
            ? Number(draft.price)
            : null

          const quantity = draft.quantity.trim()
            ? Number(draft.quantity)
            : null

          if (
            price != null &&
            (
              !Number.isFinite(price) ||
              price < 0 ||
              price >= 1e13
            )
          ) {
            throw new Error(
              `Harga ${product.itemName} tidak valid`,
            )
          }

          if (
            quantity != null &&
            (
              !Number.isFinite(quantity) ||
              quantity < 0.000001 ||
              quantity >= 1e13
            )
          ) {
            throw new Error(
              `Quantity ${product.itemName} tidak valid`,
            )
          }

          if (price == null && quantity == null) {
            throw new Error(
              `Isi harga atau quantity untuk ${product.itemName}`,
            )
          }

          return {
            inquiryItemId: draft.inquiryItemId,

            ...(price != null
              ? isCustomer
                ? { requestedPrice: price }
                : { offeredPrice: price }
              : {}),

            ...(quantity != null
              ? { quantity }
              : {}),
          }
        })

      // Jika hanya mengirim harga tanpa teks,
      // gunakan pesan default.
      const value =
        message.trim() ||
        (
          items.length > 0
            ? items.some(
                (item) =>
                  item.requestedPrice != null ||
                  item.offeredPrice != null,
              )
              ? isCustomer
                ? 'Mengajukan harga berikut.'
                : 'Memberikan penawaran harga berikut.'
              : 'Mengajukan quantity berikut.'
            : ''
        )

      if (!value) return

      if (value.length > 2000) {
        throw new Error(
          'Pesan maksimal 2000 karakter',
        )
      }

      shouldScrollRef.current = true

      await sendMessage({
        message: value,
        items,
      })

      setMessage('')
      setDraftItems([])
      setShowPriceEditor(false)

      textareaRef.current?.focus()
    } catch (error) {
      const err = error as {
        response?: {
          data?: {
            message?: string
          }
        }
        message?: string
      }

      setSubmitError(
        err.response?.data?.message ||
          err.message ||
          'Gagal mengirim pesan',
      )
    }
  }

  const canSend =
    isActive &&
    !isSending &&
    (
      Boolean(message.trim()) ||
      draftItems.some(
        (item) =>
          Boolean(item.price.trim()) ||
          Boolean(item.quantity.trim()),
      )
    )

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-white">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
            <MessageSquare
              size={18}
              className="text-muted-foreground"
            />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold">
              Percakapan
            </h3>

            <p className="text-xs text-muted-foreground">
              {threadMessages.length} pesan
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={isValidating}
          aria-label="Refresh percakapan"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              isValidating ? 'animate-spin' : ''
            }
          />
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-[360px] overflow-y-auto bg-secondary/30 p-3 sm:h-[440px] sm:p-4"
      >
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2
              size={24}
              className="animate-spin text-muted-foreground"
            />
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm text-muted-foreground">
              Gagal memuat percakapan
            </p>

            <button
              type="button"
              onClick={() => void refresh()}
              className="text-sm font-medium text-primary"
            >
              Coba lagi
            </button>
          </div>
        ) : threadMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <MessageSquare
              size={28}
              className="text-muted-foreground"
            />

            <p className="text-sm text-muted-foreground">
              Belum ada percakapan
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {threadMessages.map((item, index) => {
              const previous =
                threadMessages[index - 1]

              const showDate =
                !previous ||
                getDateKey(previous.createdAt) !==
                  getDateKey(item.createdAt)

              const isOwn =
                user?.id != null &&
                String(user.id) === item.userId

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3"
                >
                  {showDate && (
                    <div className="flex justify-center">
                      <span className="rounded-full border border-border bg-white px-3 py-1 text-[11px] text-muted-foreground">
                        {formatDateLabel(
                          item.createdAt,
                        )}
                      </span>
                    </div>
                  )}

                  <InquiryMessageBubble
                    message={item}
                    isOwn={isOwn}
                  />
                </div>
              )
            })}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      {isActive ? (
        <div className="border-t border-border bg-white">
          {/* Price attachments */}
          {showPriceEditor && (
            <div className="border-b border-border bg-secondary/30 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tag
                    size={15}
                    className="text-primary"
                  />

                  <span className="text-sm font-semibold">
                    {priceActionLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleClosePriceEditor}
                  disabled={isSending}
                  aria-label="Tutup editor harga"
                  className="rounded-md p-1 text-muted-foreground hover:bg-secondary"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex max-h-[300px] flex-col gap-3 overflow-y-auto">
                {draftItems.map((draft) => {
                  const product = inquiryItemMap.get(
                    draft.inquiryItemId,
                  )

                  if (!product) return null

                  return (
                    <div
                      key={draft.inquiryItemId}
                      className="rounded-lg border border-border bg-white p-3"
                    >
                      {/* Product info */}
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="break-words text-xs font-semibold">
                            {product.itemName}
                          </p>

                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {product.itemCode}

                            {product.unit &&
                              ` · ${product.unit}`}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeDraftItem(
                              draft.inquiryItemId,
                            )
                          }
                          disabled={isSending}
                          aria-label="Hapus produk"
                          className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                        >
                          <X size={15} />
                        </button>
                      </div>

                      {/* Latest prices */}
                      <div className="mb-3 space-y-1 rounded-md bg-secondary/50 p-2 text-xs">
                        {product.currentPrice != null && (
                          <div className="flex justify-between gap-2">
                            <span className="text-muted-foreground">
                              Harga awal
                            </span>

                            <span>
                              {formatRupiah(
                                product.currentPrice,
                              )}
                            </span>
                          </div>
                        )}

                        {product.requestedPrice != null && (
                          <div className="flex justify-between gap-2">
                            <span className="text-muted-foreground">
                              Permintaan terakhir
                            </span>

                            <span className="font-medium text-amber-700">
                              {formatRupiah(
                                product.requestedPrice,
                              )}
                            </span>
                          </div>
                        )}

                        {product.offeredPrice != null && (
                          <div className="flex justify-between gap-2">
                            <span className="text-muted-foreground">
                              Penawaran terakhir
                            </span>

                            <span className="font-medium text-emerald-700">
                              {formatRupiah(
                                product.offeredPrice,
                              )}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Inputs */}
                      <div className="grid grid-cols-2 gap-2">
                        <label className="min-w-0">
                          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
                            {priceFieldLabel}
                          </span>

                          <div className="flex items-center rounded-lg border border-border focus-within:border-primary">
                            <span className="pl-2 text-xs text-muted-foreground">
                              Rp
                            </span>

                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              step={1}
                              value={draft.price}
                              disabled={isSending}
                              placeholder="Harga"
                              onChange={(event) =>
                                updateDraftItem(
                                  draft.inquiryItemId,
                                  'price',
                                  event.target.value,
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-2 py-2 text-sm outline-none"
                            />
                          </div>
                        </label>

                        <label className="min-w-0">
                          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
                            Quantity
                          </span>

                          <div className="flex items-center rounded-lg border border-border focus-within:border-primary">
                            <input
                              type="number"
                              inputMode="decimal"
                              min={0.000001}
                              step="any"
                              value={draft.quantity}
                              disabled={isSending}
                              placeholder={
                                product.quantity != null
                                  ? String(
                                      product.quantity,
                                    )
                                  : 'Qty'
                              }
                              onChange={(event) =>
                                updateDraftItem(
                                  draft.inquiryItemId,
                                  'quantity',
                                  event.target.value,
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-2 py-2 text-sm outline-none"
                            />

                            {product.unit && (
                              <span className="pr-2 text-[10px] text-muted-foreground">
                                {product.unit}
                              </span>
                            )}
                          </div>
                        </label>
                      </div>

                      {draft.price.trim() &&
                        Number.isFinite(
                          Number(draft.price),
                        ) &&
                        Number(draft.price) >= 0 && (
                          <p className="mt-2 text-xs font-semibold text-primary">
                            {formatRupiah(
                              Number(draft.price),
                            )}
                            {product.unit &&
                              ` / ${product.unit}`}
                          </p>
                        )}
                    </div>
                  )
                })}

                {/* Add another product */}
                {availableItems.length > 0 && (
                  <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-white px-3 py-2">
                    <Plus
                      size={16}
                      className="shrink-0 text-muted-foreground"
                    />

                    <select
                      value=""
                      disabled={isSending}
                      onChange={(event) => {
                        if (event.target.value) {
                          addDraftItem(
                            event.target.value,
                          )
                        }
                      }}
                      className="w-full min-w-0 bg-transparent text-xs outline-none"
                    >
                      <option value="">
                        Pilih produk
                      </option>

                      {availableItems.map((item) => (
                        <option
                          key={item.id}
                          value={item.id}
                        >
                          {item.itemName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Message input */}
          <div className="p-3 sm:p-4">
            {submitError && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {submitError}
              </div>
            )}

            <div className="overflow-hidden rounded-xl border border-border focus-within:border-primary">
              <textarea
                ref={textareaRef}
                value={message}
                rows={2}
                maxLength={2000}
                disabled={isSending}
                placeholder="Tulis balasan..."
                onChange={(event) => {
                  setMessage(event.target.value)
                  setSubmitError('')
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault()

                    if (canSend) {
                      void handleSend()
                    }
                  }
                }}
                className="block w-full resize-none bg-transparent px-3 py-3 text-sm outline-none placeholder:text-muted-foreground"
              />

              {/* Composer actions */}
              <div className="flex items-center justify-between gap-2 px-2 pb-2">
                <div className="flex items-center gap-2">
                  {inquiry.items.length > 0 && (
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => {
                        if (showPriceEditor) {
                          handleClosePriceEditor()
                        } else {
                          handleOpenPriceEditor()
                        }
                      }}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        showPriceEditor
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-secondary'
                      }`}
                    >
                      <Tag size={14} />

                      {priceActionLabel}

                      {draftItems.length > 0 && (
                        <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">
                          {draftItems.length}
                        </span>
                      )}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canSend}
                  onClick={() => void handleSend()}
                  className="flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSending ? (
                    <Loader2
                      size={15}
                      className="animate-spin"
                    />
                  ) : (
                    <Send size={15} />
                  )}

                  <span className="hidden sm:inline">
                    Kirim
                  </span>
                </button>
              </div>
            </div>

            <p className="mt-2 hidden text-[10px] text-muted-foreground sm:block">
              Enter untuk mengirim · Shift + Enter
              untuk baris baru
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 border-t border-border bg-secondary/50 px-4 py-4">
          <Lock
            size={14}
            className="text-muted-foreground"
          />

          <p className="text-xs text-muted-foreground">
            Percakapan ini sudah tidak aktif
          </p>
        </div>
      )}
    </section>
  )
}