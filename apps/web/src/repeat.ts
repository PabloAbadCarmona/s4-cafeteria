import type { Menu, Order } from "./api";
import type { CartLines } from "./components/Cart";

/**
 * Turns a previous order into a cart for today's menu. Items that are sold out or no longer
 * on the menu are skipped, each with one notice. Prices are not read: the cart prices from the menu.
 */
export function repeatOrder(order: Order, menu: Menu): { lines: CartLines; notices: string[] } {
  const lines: CartLines = {};
  const notices: string[] = [];
  for (const line of order.lines) {
    const item = menu.items.find((i) => i.id === line.itemId);
    if (!item) {
      notices.push(`${line.itemId} ya no está en el menú y no se agregó.`);
    } else if (!item.available) {
      notices.push(`${item.name} está agotado y no se agregó.`);
    } else {
      lines[line.itemId] = (lines[line.itemId] ?? 0) + line.quantity;
    }
  }
  return { lines, notices };
}
