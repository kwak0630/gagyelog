import {
  ArrowLeftRight,
  Banknote,
  ChartLine,
  CreditCard,
  Ellipsis,
  Gift,
  HandCoins,
  Landmark,
  Percent,
  PiggyBank,
  Repeat,
  Scale,
  ShoppingBag,
  ShoppingBasket,
  Stethoscope,
  Ticket,
  TrainFront,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

// 아이콘 전체를 번들에 넣지 않도록 DB에 저장할 수 있는 이름만 연결한다.
const ICONS: Record<string, LucideIcon> = {
  'arrow-left-right': ArrowLeftRight,
  banknote: Banknote,
  'chart-line': ChartLine,
  'credit-card': CreditCard,
  ellipsis: Ellipsis,
  gift: Gift,
  'hand-coins': HandCoins,
  landmark: Landmark,
  percent: Percent,
  'piggy-bank': PiggyBank,
  repeat: Repeat,
  scale: Scale,
  'shopping-bag': ShoppingBag,
  'shopping-basket': ShoppingBasket,
  stethoscope: Stethoscope,
  ticket: Ticket,
  'train-front': TrainFront,
  utensils: Utensils,
  wallet: Wallet,
}

export function getIcon(name: string | undefined): LucideIcon {
  return (name && ICONS[name]) || Ellipsis
}
