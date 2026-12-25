export interface Category {
  id: number
  code: string
  name: string
  icon?: string
  sortOrder: number
  isActive: boolean
  createdAt: Date | string
  updatedAt: Date | string
}