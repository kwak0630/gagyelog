import {
  ArrowLeftRight,
  Banknote,
  Ellipsis,
  Gift,
  Landmark,
  Percent,
  Repeat,
  Scale,
  ShoppingBag,
  ShoppingBasket,
  Stethoscope,
  Ticket,
  TrainFront,
  Utensils,
  type LucideIcon,
} from 'lucide-react'

// 아이콘 전체를 번들에 넣지 않도록 DB에 저장할 수 있는 이름만 연결한다.
const ICONS: Record<string, LucideIcon> = {
  'arrow-left-right': ArrowLeftRight,
  banknote: Banknote,
  ellipsis: Ellipsis,
  gift: Gift,
  landmark: Landmark,
  percent: Percent,
  repeat: Repeat,
  scale: Scale,
  'shopping-bag': ShoppingBag,
  'shopping-basket': ShoppingBasket,
  stethoscope: Stethoscope,
  ticket: Ticket,
  'train-front': TrainFront,
  utensils: Utensils,
}

export function getIcon(name: string | undefined): LucideIcon {
  return (name && ICONS[name]) || Ellipsis
}
