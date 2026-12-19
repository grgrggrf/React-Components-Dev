import type { ShoppingCartItem } from "./index";
export function cartSummary(rows: readonly ShoppingCartItem[]) {
  const available = rows.filter((r) => !r.offline && r.stock >= r.quantity && r.quantity > 0);
  const selected = available.filter((r) => r.selected);
  const cents = selected.reduce((sum, r) => sum + Math.round(r.price * 100) * r.quantity, 0);
  return { available, selected, cents };
}
