# Tasks

CAF-6 — all work in `apps/web`. No API, data, schema or dependency change.

## 1. The repeat rule

- [ ] 1.1 Create `apps/web/src/repeat.ts` exporting `repeatOrder(order: Order, menu: Menu): { lines: CartLines; notices: string[] }` as `design.md` Decision 1 states — available items loaded with their quantity, sold-out items skipped with "<name> está agotado y no se agregó.", items missing from the menu skipped with "<itemId> ya no está en el menú y no se agregó.", notices in the order's line order. Verify: `npm run typecheck -w @cafeteria/web` passes.
- [ ] 1.2 Add `apps/web/test/repeat.test.ts`, one test per scenario of `specs/ordering/spec.md` under "Repeating a previous order loads it into the cart" and "Items that cannot be loaded are skipped with a notice", each named for its scenario verbatim, calling `repeatOrder` with a real menu built from the scenario's items — no mocks. Where a scenario's outcome is in the wiring (the tab, no order registered, no button without orders), the test asserts the part `repeatOrder` owns and a comment names the part verified by running the app (`design.md` Decision 4). Verify: `npm test -w @cafeteria/web -- --reporter=dot` passes, and each test fails when its rule is broken in `repeatOrder` (e.g. merging instead of replacing, loading a sold-out item).

## 2. Wiring in the interface

- [ ] 2.1 In `apps/web/src/App.tsx`, add a `notices` state and an `onRepeat(order)` handler that replaces the cart with `repeatOrder`'s `lines`, sets `notices`, and sets the tab to `"menu"` even when `lines` is empty; clear `notices` in `add`, `remove` and the placed-order callback; pass `onRepeat` to `MyOrders` and `notices` to `Cart`. Verify: typecheck passes, and reading the diff shows the existing `add`/`remove`/`onPlaced` behaviour otherwise unchanged.
- [ ] 2.2 In `apps/web/src/components/MyOrders.tsx`, accept `onRepeat` and render a "Repetir" button on each order calling `onRepeat(o)`; leave the loading and empty branches unchanged. Verify: typecheck passes; no API call added.
- [ ] 2.3 In `apps/web/src/components/Cart.tsx`, accept an optional `notices: string[]` and render each as its own line in the "Tu pedido" card; add the notice class to `apps/web/src/styles.css` using existing `:root` colours only. Verify: typecheck and build (`npm run build -w @cafeteria/web`) pass; the confirm path (`confirm`, `placeOrder`) is untouched in the diff.

## 3. Run the feature

- [ ] 3.1 With `npm run dev`, signed in as a seed employee, check by hand the scenarios no automated test covers: "Repetir" opens "Menú del día" with the cart replaced; no new order appears in "Mis pedidos" until "Confirmar pedido"; repeating an order holding "Alfajor" (sold out in the seed) shows its notice and, with nothing else loadable, an empty cart; adding an item clears the notice; an employee with no orders sees "Todavía no hiciste ningún pedido." and no button; confirming still places the order at today's prices and opens "Mis pedidos". Verify: each check observed in the running app, recorded in `implementation.md`.

## Workflow follow-up

- `/tk-close-spec` syncs `specs/ordering/spec.md` to `openspec/specs/ordering/` and archives the change after the developer has run the feature.
