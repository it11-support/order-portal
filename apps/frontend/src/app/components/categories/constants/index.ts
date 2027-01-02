import { IconItem } from "../types"

export const EMPTY_FORM = {
  code: '',
  name: '',
  icon: '',
  sortOrder: 0,
  isActive: true,
}

export const FALLBACK_ICON = 'mdi:help-circle'

export const ICONS: IconItem[] = [
  // Beverage
  { name: 'Beverage', icon: 'mdi:cup' },
  { name: 'Coffee', icon: 'mdi:coffee' },
  { name: 'Tea', icon: 'mdi:tea' },
  { name: 'Water', icon: 'mdi:water' },
  { name: 'Bottle', icon: 'mdi:bottle-soda' },
  { name: 'Glass', icon: 'mdi:glass-cocktail' },
  { name: 'Drink', icon: 'mdi:glass-mug-variant' },

  // Dairy / Food
  { name: 'Dairy', icon: 'mdi:cheese' },
  { name: 'Food', icon: 'mdi:food' },
  { name: 'Fruit', icon: 'mdi:fruit-cherries' },
  { name: 'Apple', icon: 'mdi:food-apple' },
  { name: 'Bread', icon: 'mdi:bread-slice' },
  { name: 'Egg', icon: 'mdi:egg' },
  { name: 'Grain', icon: 'mdi:barley' },

  // Sauce / Condiment
  { name: 'Sauce', icon: 'mdi:bottle-tonic' },
  { name: 'Salt', icon: 'mdi:shaker-outline' },
  { name: 'Spice', icon: 'mdi:chili-mild' },

  // Chemical
  { name: 'Chemical', icon: 'mdi:flask' },
  { name: 'Laboratory', icon: 'mdi:test-tube' },
  { name: 'Chemical Bottle', icon: 'mdi:flask-empty-outline' },
  { name: 'Spray', icon: 'mdi:spray-bottle' },

  // Cleaning
  { name: 'Cleaning', icon: 'mdi:broom' },
  { name: 'Brush', icon: 'mdi:brush' },

  // Tissue / Paper
  { name: 'Tissue', icon: 'mdi:paper-roll' },
  { name: 'Toilet', icon: 'mdi:toilet' },
  { name: 'Paper', icon: 'mdi:file-document-outline' },
  { name: 'Document', icon: 'mdi:file-outline' },

  // Packaging
  { name: 'Package', icon: 'mdi:package-variant' },
  { name: 'Box', icon: 'mdi:archive-outline' },
  { name: 'Bag', icon: 'mdi:shopping' },
  { name: 'Cart', icon: 'mdi:cart' },
  { name: 'Warehouse', icon: 'mdi:warehouse' },
  { name: 'Delivery', icon: 'mdi:truck-delivery' },

  // General
  { name: 'Home', icon: 'mdi:home-outline' },
  { name: 'Store', icon: 'mdi:store-outline' },
  { name: 'Product', icon: 'mdi:tag-outline' },
]