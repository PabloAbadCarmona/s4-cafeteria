# Implementation — CAF-6
Recorded: 2026-12-10 16:50

SCENARIOS
  "Confirmar registra el pedido del carrito"  → apps/web/test/repeat-app.test.tsx
  "El carrito usa los precios del menú de hoy"  → apps/web/test/repeat-app.test.tsx
  "Repetir carga los ítems del pedido en el carrito"  → apps/web/test/repeat-app.test.tsx
  "Repetir reemplaza lo que había en el carrito"  → apps/web/test/repeat-app.test.tsx
  "Sin pedidos no hay nada que repetir"  → apps/web/test/repeat-app.test.tsx
  "Un ítem agotado no se carga"  → apps/web/test/repeat.test.ts (rule) and apps/web/test/repeat-app.test.tsx (in the cart)
  "Un ítem que ya no está en el menú no se carga"  → apps/web/test/repeat.test.ts
  "Varios ítems omitidos dan un aviso cada uno"  → apps/web/test/repeat.test.ts
  "Si nada se puede cargar el carrito queda vacío"  → apps/web/test/repeat-app.test.tsx
  "Agregar un ítem quita los avisos"  → apps/web/test/repeat-app.test.tsx

DEVIATIONS
  - Design Decision 4 (test only through `repeatOrder`, no new dependency) was reversed after Gate 3 round 1 returned four blocking findings for behaviour scenarios with no test. The developer chose to add `jsdom`, `@testing-library/react` and `@testing-library/user-event` as devDependencies of `apps/web` (package.json, package-lock.json) and test the wiring by rendering `App` with `fetch` — the API being another deployable — stubbed. Environment is set per file (`// @vitest-environment jsdom`); existing tests stay in Node. Note at design.md Decision 4.
  - Gate 3 at the cap (3 reviews) — tk-implementation-reviewer still returns `gaps`, remaining: [significant] "Varios ítems omitidos dan un aviso cada uno" is tested only at `repeatOrder`; no test renders two notices in the "Tu pedido" card (the App tests show one notice), so a card that showed only the first would pass; [minor] "Un ítem que ya no está en el menú no se carga" is tested only at `repeatOrder`, not in the card. Code satisfies both rules on reading.
  - The three scenarios the helper test only partly covered moved to the App-level test; the helper keeps the three rule scenarios about skipped items.

ADRs WRITTEN
  none

ARCHITECTURE SECTIONS CORRECTED
  none

UNCOVERED_DECISIONS carried from Gate 2
  none

NOT COVERED BY TESTS
  Real API behaviour and visual styling (the notice colour, the "Repetir" button look): `fetch` is stubbed in the App tests. Task 3.1 (the developer's manual run) is not done yet.

CODE REVIEW
  CR-1  fixed — should-fix at apps/web/src/components/Cart.tsx:41 — skipped-item notices were plain <p> elements, never announced by a screen reader; now inside an always-rendered role="status" container
  minor: 1
  critical paths: none
  coverage: full
  project rules: RR-1, RR-3
  notes: none

Round 1 of tk-implementation-reviewer returned 4 blocking (untested behaviour scenarios) and 3 significant; fixed by the App-level tests above. Round 2: 1 significant ("Confirmar…" did not assert the cart emptied) — fixed. Round 3: gaps as listed in DEVIATIONS.

GATE 3
  tk-implementation-reviewer  gaps — remaining: two-notices-in-card and missing-from-menu scenarios tested at repeatOrder only, not in the rendered card  (after 3 round(s))
  tk-code-reviewer            clear  (after 3 round(s); CR-1 fixed in round 2)
  tk-iac-reviewer             not applicable
