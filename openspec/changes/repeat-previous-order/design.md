# Design

Story: CAF-6 · Capability: Ordering (Extending) · Governing ADRs: none

## Context

See `proposal.md` for why. The behaviour as it is today, which this change must keep:

- `App` owns the cart (`cart`, a `CartLines` map of item id → quantity) and the active tab, with no router `[OBSERVED: apps/web/src/App.tsx:14-15]`. `add` and `remove` change the cart `[OBSERVED: apps/web/src/App.tsx:32-38]`; a placed order empties the cart and opens "Mis pedidos" `[OBSERVED: apps/web/src/App.tsx:69]`.
- `Cart` prices lines from today's menu, not from any past order `[OBSERVED: apps/web/src/components/Cart.tsx:139]`, and is the only place an order is placed: `placeOrder` on "Confirmar pedido" `[OBSERVED: apps/web/src/components/Cart.tsx:141-152]`. It assumes every cart line is on the menu (`menu.items.find(...)!`) `[OBSERVED: apps/web/src/components/Cart.tsx:163]` — so a repeat must never put an unknown id in the cart.
- `MyOrders` receives only the menu, fetches the employee's orders and renders them with no action; it shows "Todavía no hiciste ningún pedido." when there are none `[OBSERVED: apps/web/src/components/MyOrders.tsx:5-13]`. An order line carries `itemId`, `quantity` and `unitPriceCents` — no name `[OBSERVED: apps/web/src/api.ts:19-27]`.
- A menu item has `available`; the menu shows sold-out items as "Agotado" and offers no "Agregar" `[OBSERVED: apps/web/src/components/MenuList.tsx:29-34]`.
- The server validates every placed order — known and available items, item limit, cutoff — and prices it from the menu `[OBSERVED: apps/api/src/orders/validate.ts:18-32]` `[OBSERVED: apps/api/src/app.ts:41-55]`. Nothing in this change touches it.
- `apps/web` tests run in Vitest's Node environment, with no DOM library; only pure helpers are tested today `[OBSERVED: apps/web/test/format.test.ts]`.

## Goals / Non-Goals

**Goals:**
- Put the repeat rule — which lines load, which are skipped and with what notice — in one pure function, so the rule is tested directly.
- Keep `Cart`'s confirm path, the API and the server's validation exactly as they are.

**Non-Goals:**
- Any API, data or schema change. No new dependency.
- Re-checking the item limit or cutoff on repeat: an old order was already within the limit, and the server checks both on confirm.
- Component or end-to-end tests (see Decision 4).

## Decisions

**1. A pure `repeatOrder(order, menu)` in a new module `apps/web/src/repeat.ts`.** It returns `{ lines: CartLines, notices: string[] }`: for each order line, in order, an item found on the menu and available goes into `lines` with its quantity; one found but not available adds `"<name> está agotado y no se agregó."`; one not found adds `"<itemId> ya no está en el menú y no se agregó."`. No prices are read — the cart prices from today's menu already.
*Alternatives:* computing inline in `App` or `MyOrders` — untestable in the Node test environment; putting it in `format.ts` — that module is display helpers, and this is cart logic.

**2. `App` owns the repeat.** It passes `MyOrders` an `onRepeat(order)` prop. `onRepeat` calls `repeatOrder`, **replaces** the cart with `lines` (not merges), stores `notices` in a new `App` state, and sets the tab to `"menu"` — also when `lines` is empty. `MyOrders` renders a "Repetir" button per order that calls `onRepeat(o)`; it never touches the cart itself and calls no API. The empty-state branch is unchanged, so no button appears without orders.
*Alternative:* passing `setCart`/`setTab` down to `MyOrders` — spreads cart ownership over two components.

**3. Notices clear on the next cart change.** `add`, `remove` and the placed-order callback in `App` clear the notices; a new repeat replaces them. `Cart` gets an optional `notices` prop and renders each as its own line in the "Tu pedido" card, with a new class in `styles.css` using the existing `:root` colours.

**4. Tests: the scenarios are tested through `repeatOrder`, at that boundary, with no new dependency — the developer's choice (2026-12-10).** One test per scenario in `specs/ordering/spec.md`, named verbatim, in `apps/web/test/repeat.test.ts`, with a real menu object, no mocks. What a pure function cannot assert — the tab shown, that no order is registered, the notices clearing on the next cart change, the button absent without orders, the existing confirm flow and today's prices — is in `App`, `MyOrders` and `Cart` wiring and is verified by reading it at Gate 3 and by the developer running the feature. Each such scenario's test asserts the part of it the helper owns, and its test says in a comment which part is verified by running the app.
*Alternatives considered with the developer:* jsdom + Testing Library (a new dependency); Playwright end-to-end (already installed for `capture`, but no end-to-end suite exists).

> **Deviation:** Gate 3 rejected untested wiring scenarios; the developer chose jsdom + Testing Library (dev dependencies added to `apps/web`), and the wiring scenarios are tested by rendering `App` with `fetch` stubbed — see implementation.md, DEVIATIONS.

## Risks / Trade-offs

- [The wiring scenarios have no automated test] → `/tk-implement-spec` lists them for the developer's run of the feature; Gate 3 reads the wiring against the spec.
- [An old order line for an item now missing shows its raw id (e.g. `tamal`)] → accepted by the developer: the order line holds no name.
- [A repeated cart the server would refuse (e.g. the cutoff has passed)] → unchanged behaviour: the cart shows the server's refusal on confirm, as for any cart.

## Migration Plan

None — a web-only change with no stored data. Rollback is reverting the commit.
