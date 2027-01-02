export const INQUIRY_UPDATED_EVENT = 'inquiry:updated'

export type InquiryUpdatedDetail = {
  inquiryId?: string
}

export const emitInquiryUpdated = (inquiryId?: string) => {
  window.dispatchEvent(
    new CustomEvent<InquiryUpdatedDetail>(
      INQUIRY_UPDATED_EVENT,
      {
        detail: { inquiryId },
      },
    ),
  )
}