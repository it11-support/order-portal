import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Shell } from '@layouts'
import { useOrders } from '@contexts'
import type { Order } from '@repo/shared'
import ProductSelection from './product-selection/ProductSelection'
import CustomerSelection from './CustomerSelection'
import { OrderDraft } from './OrderDraft'
import Stepper from './Stepper'
import ConfirmDialog from '../common/ConfirmDialog'
import {
  useCustomerSearch,
  useOrderForm,
  useProductCatalog,
  useOrderLines,
  useOrderDraft,
} from './hooks'

type ConfirmAction = 'clear' | 'delete' | 'submit'

const SalesOrderEntryPage = () => {
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)

  const location = useLocation()
  const incomingDraft = (location.state as { resumeDraft?: Order } | null)?.resumeDraft

  const { submitForCustomer, orders, refreshOrders } = useOrders()

  const form = useOrderForm()
  const customerSearch = useCustomerSearch(form.step)

  const catalog = useProductCatalog(
    form.customerId,
    form.debouncedProductSearch,
    form.historyPage,
    form.pricelistPage,
    form.step === 'product',
  )

  const products = useMemo(
    () => [...catalog.historyProducts, ...catalog.pricelistProducts],
    [catalog.historyProducts, catalog.pricelistProducts],
  )

  const cart = useOrderLines(products, form.step, form.setStep)

  const draft = useOrderDraft({
    orders,
    customers: customerSearch.customers,
    incomingDraft,
    refreshOrders,
    submitForCustomer,
    form,
    cart,
    customerSearch,
  })

  const {
    step,
    setStep,
    selectedCustomer,
    customerId,
    productSearch,
    productSuggestionsOpen,
    setProductSuggestionsOpen,
    activeSuggestionIndex,
    setActiveSuggestionIndex,
    suggestionRefs,
    cartDialogProduct,
    setCartDialogProduct,
    cartOpenRequest,
    productTab,
    setProductTab,
    historyPage,
    setHistoryPage,
    pricelistPage,
    setPricelistPage,
    notes,
    setNotes,
    activeDraftId,
    posting,
    searchingProducts,
    onProductSearch,
    openProductCart,
    resetProductSearch,
  } = form

  const {
    search,
    onCustomerSearch,
    customerSuggestionsOpen,
    setCustomerSuggestionsOpen,
    activeCustomerIndex,
    setActiveCustomerIndex,
    customerResultsReady,
    customerSuggestions,
    customers,
    isSuggestedResult,
  } = customerSearch

  const {
    historyProducts,
    historyMeta,
    historyLoading,
    historyError,
    pricelistProducts,
    pricelistMeta,
    pricelistLoading,
    pricelistError,
    productSuggestions,
    suggestionsLoading,
    historyIsSuggestedResult,
    pricelistIsSuggestedResult,
  } = catalog

  const { lines, addLine, setLineQty, removeLine, total, totalQty } = cart

  const { allDrafts, resumeDraft, saveDraft, cancelDraft, submit } = draft

  const selectCustomer = (customer: Parameters<typeof form.selectCustomer>[0]) => {
    form.selectCustomer(customer)
    cart.setLines([])
    setNotes('')
    customerSearch.setSearch('')
    customerSearch.setActiveCustomerIndex(-1)
    customerSearch.setCustomerSuggestionsOpen(false)
  }

  const handleConfirm = async () => {
    if (posting) return

    switch (confirmAction) {
      case 'clear':
        cart.setLines([])
        setNotes('')
        break

      case 'delete':
        if (activeDraftId) {
          await cancelDraft(activeDraftId)
        }
        break

      case 'submit':
        if (!customerId || !lines.length) return

        await submit()
        break
    }
  }

  const confirmConfig = {
    clear: {
      title: 'Kosongkan pesanan?',
      text: 'Seluruh produk dan catatan pesanan akan dikosongkan.',
      confirmLabel: 'Kosongkan',
      variant: 'danger',
    },
    delete: {
      title: 'Hapus draft?',
      text: 'Draft pesanan ini akan dibatalkan dan tidak dapat dilanjutkan kembali.',
      confirmLabel: 'Hapus Draft',
      variant: 'danger',
    },
    submit: {
      title: 'Kirim pesanan?',
      text: `Pesanan untuk ${selectedCustomer?.CardName ?? 'customer'} akan dikirim dengan status menunggu konfirmasi.`,
      confirmLabel: 'Kirim Order',
      variant: 'primary',
    },
  } as const

  return (
    <Shell title="Input Order Customer" showBack={false}>
      <div className="max-w-3xl space-y-4">
        <p className="rounded-xl bg-secondary p-3 text-xs text-muted-foreground">
          Order yang dibuat di sini masuk ke daftar order customer dengan status menunggu
          konfirmasi, dan customer menerima notifikasi. Harga dihitung dari harga aktual customer
          untuk produk yang pernah dibeli, price list untuk produk baru.
        </p>

        <nav
          aria-label="Tahapan order"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <Stepper step={step} />
        </nav>

        {step === 'customer' && (
          <>
            <OrderDraft
              drafts={allDrafts}
              onResume={resumeDraft}
              onCancel={cancelDraft}
              disabled={posting}
            />

            <CustomerSelection
              search={search}
              onCustomerSearch={onCustomerSearch}
              customerSuggestionsOpen={customerSuggestionsOpen}
              setCustomerSuggestionsOpen={setCustomerSuggestionsOpen}
              activeCustomerIndex={activeCustomerIndex}
              setActiveCustomerIndex={setActiveCustomerIndex}
              customerResultsReady={customerResultsReady}
              customerSuggestions={customerSuggestions}
              customers={customers}
              selectCustomer={selectCustomer}
              customerSearchRef={customerSearch.customerSearchRef}
              customerOptionRefs={customerSearch.customerOptionRefs}
              isSuggestedResult={isSuggestedResult}
            />
          </>
        )}

        {step === 'product' && selectedCustomer && (
          <ProductSelection
            customer={{
              selectedCustomer,
              activeDraftId,
              posting,
              onBack: () => setStep('customer'),
              onCancelDraft: cancelDraft,
              onSaveDraft: saveDraft,
            }}
            order={{
              lines,
              totalQty,
              total,
              notes,
              onNotesChange: setNotes,
              onRemoveLine: removeLine,
              onSetLineQty: setLineQty,
              onClear: () => {
                if (posting) return

                setConfirmAction(activeDraftId ? 'delete' : 'clear')
              },
              onSubmit: () => {
                if (posting || !customerId || !lines.length) return

                setConfirmAction('submit')
              },
              addLine,
            }}
            search={{
              productSearchRef: form.productSearchRef,
              productSearch,
              onProductSearch,
              resetProductSearch,
              productSuggestionsOpen,
              setProductSuggestionsOpen,
              activeSuggestionIndex,
              setActiveSuggestionIndex,
              suggestionsLoading:
                suggestionsLoading || productSearch.trim() !== form.debouncedProductSearch.trim(),
              productSuggestions,
              suggestionRefs,
              openProductCart,
              searchingProducts,
            }}
            catalog={{
              productTab,
              setProductTab,

              historyProducts,
              historyMeta,
              historyPage,
              setHistoryPage,
              historyLoading,
              historyError,
              historyIsSuggestedResult,

              pricelistProducts,
              pricelistMeta,
              pricelistPage,
              setPricelistPage,
              pricelistLoading,
              pricelistError,
              pricelistIsSuggestedResult,
            }}
            cartDialog={{
              cartDialogProduct,
              setCartDialogProduct,
              cartOpenRequest,
            }}
          />
        )}
      </div>

      {confirmAction && (
        <ConfirmDialog
          open
          {...confirmConfig[confirmAction]}
          onConfirm={handleConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </Shell>
  )
}

export default SalesOrderEntryPage
