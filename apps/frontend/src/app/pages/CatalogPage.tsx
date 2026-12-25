import { useEffect, useState } from 'react'
import { Shell } from '@layouts'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth, useCategories } from '@contexts'

import ActiveCartList from '@components/cart/ActiveCartList'

import CatalogHeader from '@components/catalog/CatalogHeader'
import SavedDrafts from '@components/catalog/SavedDrafts'
import CatalogProducts from '@components/catalog/CatalogProducts'
import CartActionBar from '@components/catalog/CartActionBar'
import { useCatalogDrafts } from '@components/catalog/hooks/useCatalogDrafts'
import { useCatalogInquiry } from '@components/catalog/hooks/useCatalogInquiry'

const CatalogPage = () => {
  const { user: currentUser, isAdmin, isSalesAdmin, isCustomer } = useAuth()

  const navigate = useNavigate()
  const isNonCustomer = isAdmin || isSalesAdmin

  const [favoriteOnly, setFavoriteOnly] = useState(false)

  const { search, setSearch, error: categoriesError } = useCategories()

  const {
    cart,
    notes,
    setNotes,
    savedDrafts,
    savingDraft,
    draftActionId,
    expandedDraftId,
    setExpandedDraftId,
    editingDraftId,
    catalogRef,
    continueDraft,
    cancelSavedDraft,
    saveCustomerDraft,
    submitCustomerOrder,
    confirmExitDraft,
  } = useCatalogDrafts(isCustomer)

  const {
    catalogProducts,
    catalogLoading,
    catalogFetching,
    catalogReachingEnd,
    loadMoreCatalog,
    catalogTotal,
    catalogError,
    isSuggestedResult,
    otherProducts,
  } = useCatalogInquiry(isNonCustomer, isCustomer && favoriteOnly)

  const [searchParams, setSearchParams] = useSearchParams()
  const draftId = searchParams.get('draftId')

  useEffect(() => {
    if (!isCustomer || !draftId || savingDraft) return

    const draft = savedDrafts.find((item) => item.id === draftId)

    if (!draft) return

    continueDraft(draft)

    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('draftId')
        return next
      },
      { replace: true },
    )
  }, [isCustomer, draftId, savedDrafts, savingDraft, continueDraft, setSearchParams])

  const error = categoriesError || catalogError

  return (
    <Shell title="TSM Order Portal" showBack={false}>
      <div className="space-y-6 pb-36">
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <CatalogHeader
          name={currentUser?.name}
          cardCode={currentUser?.customer?.CardCode}
          search={search}
          onSearch={() => navigate('/search')}
          onClearSearch={() => setSearch('')}
        />

        {isCustomer && (
          <SavedDrafts
            drafts={savedDrafts.filter((draft) => draft.id !== editingDraftId)}
            expandedDraftId={expandedDraftId}
            editingDraftId={editingDraftId}
            draftActionId={draftActionId}
            savingDraft={savingDraft}
            onExpand={setExpandedDraftId}
            onContinue={continueDraft}
            onCancel={(id) => void cancelSavedDraft(id)}
          />
        )}

        <CatalogProducts
          isCustomer={isCustomer}
          isNonCustomer={isNonCustomer}
          products={catalogProducts}
          loading={catalogLoading}
          fetching={catalogFetching}
          reachingEnd={catalogReachingEnd}
          total={catalogTotal}
          loadMore={loadMoreCatalog}
          cart={cart}
          catalogRef={catalogRef}
          isSuggestedResult={isSuggestedResult}
          otherProducts={otherProducts}
          favoriteOnly={isCustomer && favoriteOnly}
          onFavoriteOnlyChange={setFavoriteOnly}
        />

        {isCustomer && <ActiveCartList />}
      </div>

      {isCustomer && (
        <CartActionBar
          cart={cart}
          editingDraftId={editingDraftId}
          savingDraft={savingDraft}
          onSave={saveCustomerDraft}
          onSubmit={submitCustomerOrder}
          onExitDraft={confirmExitDraft}
          onCancelDraft={(id) => void cancelSavedDraft(id)}
          notes={notes}
          onNotesChange={setNotes}
        />
      )}
    </Shell>
  )
}

export default CatalogPage
