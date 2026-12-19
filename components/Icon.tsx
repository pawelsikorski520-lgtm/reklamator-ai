import {
  Car,
  CircleHelp,
  FileText,
  Hammer,
  Landmark,
  Laptop,
  Package,
  Plane,
  RadioTower,
  Shirt,
  ShoppingCart,
  Smartphone,
  WashingMachine,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  Smartphone,
  Laptop,
  WashingMachine,
  ShoppingCart,
  Package,
  Car,
  Hammer,
  RadioTower,
  Plane,
  Landmark,
  Shirt,
  FileText,
  CircleHelp,
};

export default function CategoryIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const Icon = ICONS[name] || FileText;
  return <Icon size={size} strokeWidth={1.9} className={className} aria-hidden="true" />;
}
