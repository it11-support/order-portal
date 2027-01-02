import React from 'react'
import { Icon } from '@iconify/react'
import { FALLBACK_ICON } from './constants'
import { CategoryIconProps } from './types'


const CategoryIcon: React.FC<CategoryIconProps> = ({ name, size, width, height, className }) => {
  const iconSize = width || height || size || 16
  if (!name)
    return <Icon icon={FALLBACK_ICON} width={iconSize} height={iconSize} className={className} />
  return <Icon icon={name} width={iconSize} height={iconSize} className={className} />
}

export default CategoryIcon
