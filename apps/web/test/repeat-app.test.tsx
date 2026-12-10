// @vitest-environment jsdom
// The App is rendered for real; only the API — another deployable — is stood in for, at `fetch`.
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Menu, Order } from "../src/api";

const menu: Menu = {
  maxItemsPerOrder: 10,
  orderCutoffHour: 11,
  items: [
    { id: "lomo", name: "Lomo saltado", description: "", category: "main", priceCents: 1850, available: true },
    { id: "chicha", name: "Chicha morada", description: "", category: "drink", priceCents: 300, available: true },
    { id: "chifles", name: "Chifles", description: "", category: "snack", priceCents: 250, available: true },
    { id: "alfajor", name: "Alfajor", description: "", category: "dessert", priceCents: 400, available: false },
  ],
};

const order = (id: string, lines: [string, number][], unitPriceCents = 100): Order => ({
  id,
  lines: lines.map(([itemId, quantity]) => ({ itemId, quantity, unitPriceCents })),
  subtotalCents: 0,
  discountCents: 0,
  totalCents: 0,
  status: "delivered",
  createdAt: `2026-12-0${id}T12:00:00.000Z`,
});

let orders: Order[];
let placed: unknown[];

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

async function openApp() {
  vi.resetModules();
  sessionStorage.setItem("token", "t");
  sessionStorage.setItem("name", "Ana Pérez");
  const { App } = await import("../src/App");
  render(<App />);
  await screen.findByText("Menú del día", { selector: "button" });
  await screen.findByText("Lomo saltado", { selector: "strong" });
  return userEvent.setup();
}

const cart = () => screen.getByRole("complementary");
const cartLines = () =>
  [...cart().querySelectorAll(".cart-lines li")].map((li) => [
    li.children[0].textContent,
    li.querySelector(".qty")!.textContent!.replace(/[−+]/g, ""),
  ]);
const addFromMenu = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  const card = screen.getByText(name, { selector: "strong" }).closest("li")!;
  await user.click(within(card).getByRole("button", { name: "Agregar" }));
};
const repeatNth = async (user: ReturnType<typeof userEvent.setup>, n: number) => {
  await user.click(screen.getByRole("button", { name: "Mis pedidos" }));
  await user.click((await screen.findAllByRole("button", { name: "Repetir" }))[n]);
};

beforeEach(() => {
  orders = [];
  placed = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === "/api/menu") return json(menu);
      if (path === "/api/orders/mine") return json({ orders });
      if (path === "/api/orders" && init?.method === "POST") {
        placed.push(JSON.parse(init.body as string));
        return json(order("9", [["lomo", 1]]), 201);
      }
      throw new Error(`unexpected request ${path}`);
    }),
  );
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("repeating an order in the app", () => {
  it("Repetir carga los ítems del pedido en el carrito", async () => {
    orders = [order("1", [["lomo", 1], ["chicha", 2]])];
    const user = await openApp();
    await repeatNth(user, 0);
    expect(screen.getByRole("button", { name: "Menú del día" }).className).toContain("active");
    expect(cartLines()).toEqual([["Lomo saltado", "1"], ["Chicha morada", "2"]]);
    expect(placed).toEqual([]);
  });

  it("Repetir reemplaza lo que había en el carrito", async () => {
    orders = [order("1", [["lomo", 1]])];
    const user = await openApp();
    await addFromMenu(user, "Chifles");
    expect(cartLines()).toEqual([["Chifles", "1"]]);
    await repeatNth(user, 0);
    expect(cartLines()).toEqual([["Lomo saltado", "1"]]);
  });

  it("Si nada se puede cargar el carrito queda vacío", async () => {
    orders = [order("1", [["alfajor", 1]])];
    const user = await openApp();
    await addFromMenu(user, "Chifles");
    await repeatNth(user, 0);
    expect(screen.getByRole("button", { name: "Menú del día" }).className).toContain("active");
    expect(cartLines()).toEqual([]);
    expect(within(cart()).getByText("Tu pedido está vacío.")).toBeTruthy();
    expect(within(cart()).getByText("Alfajor está agotado y no se agregó.")).toBeTruthy();
  });

  it("Un ítem agotado no se carga", async () => {
    orders = [order("1", [["lomo", 1], ["alfajor", 1]])];
    const user = await openApp();
    await repeatNth(user, 0);
    expect(cartLines()).toEqual([["Lomo saltado", "1"]]);
    expect(within(cart()).getByText("Alfajor está agotado y no se agregó.")).toBeTruthy();
    expect(within(cart()).getByRole("status").textContent).toContain("Alfajor está agotado y no se agregó.");
  });

  it("Agregar un ítem quita los avisos", async () => {
    orders = [order("1", [["lomo", 1], ["alfajor", 1]])];
    const user = await openApp();
    await repeatNth(user, 0);
    expect(within(cart()).getByText("Alfajor está agotado y no se agregó.")).toBeTruthy();
    await addFromMenu(user, "Chicha morada");
    expect(within(cart()).queryByText("Alfajor está agotado y no se agregó.")).toBeNull();
    expect(cartLines()).toEqual([["Lomo saltado", "1"], ["Chicha morada", "1"]]);
  });

  it("Sin pedidos no hay nada que repetir", async () => {
    const user = await openApp();
    await user.click(screen.getByRole("button", { name: "Mis pedidos" }));
    expect(await screen.findByText("Todavía no hiciste ningún pedido.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Repetir" })).toBeNull();
  });

  it("Confirmar registra el pedido del carrito", async () => {
    const user = await openApp();
    await addFromMenu(user, "Lomo saltado");
    await user.click(screen.getByRole("button", { name: "Confirmar pedido" }));
    await waitFor(() => expect(placed).toEqual([{ lines: [{ itemId: "lomo", quantity: 1 }] }]));
    expect(await screen.findByText("Todavía no hiciste ningún pedido.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mis pedidos" }).className).toContain("active");
    await user.click(screen.getByRole("button", { name: "Menú del día" }));
    expect(cartLines()).toEqual([]);
  });

  it("El carrito usa los precios del menú de hoy", async () => {
    orders = [order("1", [["lomo", 2]], 999)];
    const user = await openApp();
    await repeatNth(user, 0);
    expect(within(cart()).getByText("S/ 37.00")).toBeTruthy();
  });
});
