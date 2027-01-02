import { Product } from "../product"

export type InquiryStatus =
  | 'pending'
  | 'responded'
  | 'closed'
  | 'cancelled'

export type InquiryItem = {
  id: string
  inquiryId: string

  itemCode: string
  itemName: string

  quantity: number | null
  unit: string | null

  currentPrice: number | null
  requestedPrice: number | null
  offeredPrice: number | null

  notes: string | null

  createdAt: string
  updatedAt: string
}

export type Inquiry = {
  id: string
  inquiryNumber: string

  userId: string
  userName: string | null

  customerId: number
  customerName: string | null
  cardCode: string | null

  salesPersonId: string | null
  salesPersonName: string | null

  notes: string
  salesNotes: string | null

  status: InquiryStatus

  respondedBy: string | null
  respondedAt: string | null
  closedAt: string | null

  createdAt: string
  updatedAt: string

  items: InquiryItem[]
}


export type CreateInquiryItemInput = {
  itemCode: string
  quantity?: number | null
  unit?: string | null
  requestedPrice?: number | null
  notes?: string | null
}

export type CreateInquiryInput = {
  notes: string
  items?: CreateInquiryItemInput[]
}

export type RespondInquiryItemInput = {
  id: string
  offeredPrice: number | null
}

export type RespondInquiryInput = {
  salesNotes?: string | null
  items?: RespondInquiryItemInput[]
}


export type InquiryListQuery = {
  search?: string
  status?: InquiryStatus

  customerId?: number
  salesPersonId?: string

  dateFrom?: string
  dateTo?: string

  page?: number
  pageSize?: number
}

export type InquiryListResponse = {
  data: Inquiry[]

  meta: {
    current_page: number
    total_pages: number
    total_records: number
    limit: number
  }
}

export const INQUIRY_STATUS = {
  PENDING: 'pending',
  RESPONDED: 'responded',
  CLOSED: 'closed',
  CANCELLED: 'cancelled',
} as const

export type InquiryAction =
  | 'created'
  | 'responded'
  | 'message_added'
  | 'closed'
  | 'cancelled'

export type InquiryUpdatedEvent = {
  type: 'inquiry.updated'
  data: {
    inquiryId: string
    action: InquiryAction
  }
  timestamp: string
  userId: number
}

export type InquiryMessage = {
  id: string
  inquiryId: string
  userId: string
  userName: string | null
  userRole: string | null
  message: string
  createdAt: string
  items: InquiryMessageItem[]
}

export type CreateInquiryMessageInput = {
  message: string
  items?: CreateInquiryMessageItemInput[]
}

export type InquiryMessagesResponse = {
  data: InquiryMessage[]
}

export type InquiryMessageItem = {
  id: string
  messageId: string
  inquiryItemId: string
  itemCode: string
  itemName: string
  unit: string | null
  requestedPrice: number | null
  offeredPrice: number | null
  quantity: number | null
}

export type CreateInquiryMessageItemInput = {
  inquiryItemId: string
  requestedPrice?: number | null
  offeredPrice?: number | null
  quantity?: number | null
}
export interface InquiryCardProps {
  inquiry: Inquiry
  isCustomer: boolean
  onClick: () => void
}

export interface InquiryDetailInfoProps {
  inquiry: Inquiry
}

export type InquiryDraftItem = {
  product: Product
  quantity: string
  requestedPrice: string
}

export type InquiryDialogContentProps = {
  open: boolean
  onClose: () => void
  products?: Product[]
  onSuccess?: (_inquiry: Inquiry) => void
}

export type InquiryItemCardProps = {
  item: InquiryItem
}

export type InquiryMessageBubbleProps = {
  message: InquiryMessage
  isOwn: boolean
}

export type InquiryResponseFormProps = {
  inquiry: Inquiry
  isSubmitting: boolean
  onSubmit: (_payload: RespondInquiryInput) => Promise<void>
}


export type InquiryStatusBadgeProps = {
  status: InquiryStatus
}

export type InquiryThreadProps = {
  inquiry: Inquiry
}

export type DraftMessageItem = {
  inquiryItemId: string
  price: string
  quantity: string
}

export type InquiryUpdatedDetail = {
  inquiryId?: string
}

export type InquiryMutationResponse = {
  message: string
  data: Inquiry
}

export type RespondArgs = {
  id: string
  payload: RespondInquiryInput
}