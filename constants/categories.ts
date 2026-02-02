import { Coffee, UtensilsCrossed, Moon, ChefHat, MoreHorizontal, Utensils, Pizza, Store } from 'lucide-react'
import { LucideIcon } from 'lucide-react'

export interface CategoryConfig {
  id: string
  label: string
  inputLabel: string // 入力用（英語＋日本語）
  badgeLabel: string // 表示用（英語のみ）
  color: string
  bgColor: string
  borderColor: string
  icon: LucideIcon
}

export const CATEGORIES: Record<string, CategoryConfig> = {
  cafe: {
    id: 'cafe',
    label: 'cafe',
    inputLabel: '☕️ Cafe / カフェ・喫茶',
    badgeLabel: 'Cafe',
    color: '#f43f5e', // rose-500
    bgColor: '#fdf2f8', // rose-50
    borderColor: '#f9a8d4', // rose-300
    icon: Coffee,
  },
  noodles: {
    id: 'noodles',
    label: 'noodles',
    inputLabel: '🍜 Noodles / ラーメン・麺',
    badgeLabel: 'Noodles',
    color: '#f59e0b', // amber-500
    bgColor: '#fffbeb', // amber-50
    borderColor: '#fcd34d', // amber-300
    icon: UtensilsCrossed,
  },
  dining: {
    id: 'dining',
    label: 'dining',
    inputLabel: '🍱 Dining / 定食・和食',
    badgeLabel: 'Dining',
    color: '#10b981', // emerald-500
    bgColor: '#ecfdf5', // emerald-50
    borderColor: '#6ee7b7', // emerald-300
    icon: ChefHat,
  },
  western: {
    id: 'western',
    label: 'western',
    inputLabel: '🍝 Western / 洋食・ビストロ',
    badgeLabel: 'Western',
    color: '#3b82f6', // blue-500
    bgColor: '#eff6ff', // blue-50
    borderColor: '#93c5fd', // blue-300
    icon: Pizza,
  },
  night: {
    id: 'night',
    label: 'night',
    inputLabel: '🍺 Night / 居酒屋・バル',
    badgeLabel: 'Night',
    color: '#6366f1', // indigo-500
    bgColor: '#eef2ff', // indigo-50
    borderColor: '#a5b4fc', // indigo-300
    icon: Moon,
  },
  ethnic: {
    id: 'ethnic',
    label: 'ethnic',
    inputLabel: '🍛 Ethnic / カレー・エスニック',
    badgeLabel: 'Ethnic',
    color: '#f97316', // orange-500
    bgColor: '#fff7ed', // orange-50
    borderColor: '#fdba74', // orange-300
    icon: Utensils,
  },
  chain: {
    id: 'chain',
    label: 'chain',
    inputLabel: '🏬 Chain Store / チェーン店',
    badgeLabel: 'Chain Store',
    color: '#475569', // slate-600
    bgColor: '#f1f5f9', // slate-100
    borderColor: '#94a3b8', // slate-400
    icon: Store,
  },
  others: {
    id: 'others',
    label: 'others',
    inputLabel: '🍴 Others / その他',
    badgeLabel: 'Others',
    color: '#64748b', // slate-500
    bgColor: '#f8fafc', // slate-50
    borderColor: '#cbd5e1', // slate-300
    icon: MoreHorizontal,
  },
}

export const CATEGORY_OPTIONS = Object.values(CATEGORIES).map((cat) => ({
  value: cat.id,
  label: cat.inputLabel, // 入力用ラベル（英語＋日本語）
}))

export function getCategoryConfig(category: string): CategoryConfig {
  // 旧カテゴリー名との互換性を保つ
  const categoryMap: Record<string, string> = {
    'Cafe & Sweets': 'cafe',
    'Noodles': 'noodles',
    'Dining & Teishoku': 'dining',
    'Night & Bar': 'night',
    'Other Flavors': 'others',
    'その他': 'others',
  }
  
  const normalizedCategory = categoryMap[category] || category
  return CATEGORIES[normalizedCategory] || CATEGORIES['others']
}

