import React from 'react'

import type { QtyControlProps } from './types'
import { useQtyControl } from './hooks/useQtyControl'

import PriceConfirmDialog from './dialogs/PriceConfirmDialog'
import QuantityDialog from './dialogs/QuantityDialog'

import AddToCartButton from './controls/AddToCartButton'
import QuantityControls from './controls/QuantityControls'
import { InquiryDialog } from '../inquiry/InquiryDialog'

const QtyControlComponent = (props: QtyControlProps) => {
  const state = useQtyControl(props)

  const {
    product,
    listMode,
    disabled,
    qty,
    editing,
    showPriceConfirm,
    closeDialog,
    handleAcceptPrice,
    hasPrice,
    handleOpenInquiry,
    showInquiry,
    handleCloseInquiry,
  } = state

  const showAddButton = listMode || (qty === 0 && !editing && !disabled)

  return (
    <>
      <PriceConfirmDialog
        showPriceConfirm={showPriceConfirm}
        closeDialog={closeDialog}
        product={product}
        hasPrice={hasPrice}
        handleAcceptPrice={handleAcceptPrice}
        handleOpenInquiry={handleOpenInquiry}
      />
      <InquiryDialog open={showInquiry} products={[product]} onClose={handleCloseInquiry} />

      <QuantityDialog {...state} />

      {showAddButton ? (
        <AddToCartButton {...state} cardcode={props.cardcode} />
      ) : (
        <QuantityControls {...state} />
      )}
    </>
  )
}

export const QtyControl = React.memo(QtyControlComponent)
