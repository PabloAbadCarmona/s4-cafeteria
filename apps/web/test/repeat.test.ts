import { describe, expect, it } from "vitest";
import type { Menu, MenuItem, Order } from "../src/api";
import { repeatOrder } from "../src/repeat";

const item = (id: string, name: string, available = true): MenuItem => ({
  id,
  name,
  description: "",
  category: "main",
  priceCents: 1000,
  available,
});

const menuOf = (...items: MenuItem[]): Menu => ({ items, maxItemsPerOrder: 10, orderCutoffHour: 11 });

const orderOf = (...lines: [string, number][]): Order => ({
  id: "o1",
  lines: lines.map(([itemId, quantity]) => ({ itemId, quantity, unitPriceCents: 900 })),
  subtotalCents: 0,
  discountCents: 0,
  totalCents: 0,
  status: "delivered",
  createdAt: "2026-12-09T12:00:00.000Z",
});

const lomo = item("lomo", "Lomo saltado");

describe("repeatOrder", () => {
  it("Un ítem agotado no se carga", () => {
    const alfajor = item("alfajor", "Alfajor", false);
    const result = repeatOrder(orderOf(["lomo", 1], ["alfajor", 1]), menuOf(lomo, alfajor));
    expect(result.lines).toEqual({ lomo: 1 });
    expect(result.notices).toEqual(["Alfajor está agotado y no se agregó."]);
  });

  it("Un ítem que ya no está en el menú no se carga", () => {
    const result = repeatOrder(orderOf(["lomo", 1], ["tamal", 1]), menuOf(lomo));
    expect(result.lines).toEqual({ lomo: 1 });
    expect(result.notices).toEqual(["tamal ya no está en el menú y no se agregó."]);
  });

  it("Varios ítems omitidos dan un aviso cada uno", () => {
    const alfajor = item("alfajor", "Alfajor", false);
    const soldOutChifles = item("chifles", "Chifles", false);
    const result = repeatOrder(
      orderOf(["lomo", 1], ["alfajor", 1], ["chifles", 1]),
      menuOf(lomo, alfajor, soldOutChifles),
    );
    expect(result.lines).toEqual({ lomo: 1 });
    expect(result.notices).toEqual(["Alfajor está agotado y no se agregó.", "Chifles está agotado y no se agregó."]);
  });
});
