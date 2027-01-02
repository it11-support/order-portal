import { ReactNode } from "react"
import { useCategories } from "./hooks"

export interface IconItem {
  name: string
  icon: string
}

export interface IconPickerProps {
  value?: string
  onChange: (iconName: string) => void
}

export type CategoryFormDialogProps = {
  cat: ReturnType<typeof useCategories>
}

export interface CategoryIconProps {
  name?: string
  size?: number
  width?: number
  height?: number
  className?: string
}

export type CategoryTableProps = {
  cat: ReturnType<typeof useCategories>
}

export type CategoryTableMobileProps = {
  cat: ReturnType<typeof useCategories>
}


export type SortableCategoryRowProps = {
  id: number
  children: ReactNode
  disabled?: boolean
}