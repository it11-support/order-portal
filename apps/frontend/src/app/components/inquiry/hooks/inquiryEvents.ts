import { InquiryUpdatedDetail } from "@repo/shared"
import { INQUIRY_UPDATED_EVENT } from "../constants"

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