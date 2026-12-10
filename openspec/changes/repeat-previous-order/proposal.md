# Proposal

Story: CAF-6 — Repetir un pedido anterior
Capability: Ordering (Extending — existing cart and order placement behaviour must survive)
Governing ADRs: none — no ADR governs Ordering (`docs/architecture.md` §5); binding NFR: none
Data and schema impact: none — web-only change, no API, data or schema change

## Why

Many employees order the same lunch several times a week and rebuild the cart item by item each time. The cafeteria's head of operations asked for a button in "Mis pedidos" that loads a previous order's items into the cart, so the employee only reviews and confirms.

## What Changes

- Each order in "Mis pedidos" gets a "Repetir" button.
- Pressing it **replaces** the cart with that order's items and quantities, and switches to the "Menú del día" tab, where the "Tu pedido" card shows them.
- Repeating never places an order: the employee confirms from the cart as always, through the same API validations.
- An item of the old order that is sold out today (`available: false`) is not loaded; the employee sees one notice line per such item: "<nombre> está agotado y no se agregó."
- An item of the old order that is no longer on today's menu is not loaded; the employee sees one notice line per such item: "<id> ya no está en el menú y no se agregó." (the order line holds only the item's id, so the id is what is shown).
- If nothing can be loaded, the tab still switches to "Menú del día" with an empty cart and the notices.
- The notices stay until the next change to the cart (adding, removing, placing an order, or repeating again).
- The cart uses today's menu prices, as it already does.

Not in this change (story *Out of scope*): repeating without going through the cart; saving favourite orders; changing prices.

## Capabilities

### New Capabilities
- `ordering`: the cart and order placement. This change adds its first requirements: the cart as it behaves today (what it holds, its prices, that confirming is the only way an order is placed) and repeating a previous order into it.

### Modified Capabilities
- none — `openspec/specs/` holds no spec yet.

## Acceptance criteria (CAF-6, verbatim)

```gherkin
Feature: Pedido del día

  Scenario: Repetir carga los ítems del pedido en el carrito
    Given un empleado con un pedido anterior de 1 "Lomo saltado" y 2 "Chicha morada"
    And el carrito vacío
    When pulsa "Repetir" en ese pedido de "Mis pedidos"
    Then ve la pestaña "Menú del día"
    And la tarjeta "Tu pedido" tiene 1 "Lomo saltado" y 2 "Chicha morada"
    And no se registró ningún pedido nuevo

  Scenario: Repetir reemplaza lo que había en el carrito
    Given un empleado con 1 "Chifles" en el carrito
    When pulsa "Repetir" en un pedido de 1 "Lomo saltado"
    Then la tarjeta "Tu pedido" tiene solo 1 "Lomo saltado"

  Scenario: Un ítem agotado no se carga
    Given un pedido anterior de 1 "Lomo saltado" y 1 "Alfajor"
    And "Alfajor" está agotado
    When el empleado pulsa "Repetir" en ese pedido
    Then la tarjeta "Tu pedido" tiene solo 1 "Lomo saltado"
    And ve el aviso "Alfajor está agotado y no se agregó."
```

Decided with the developer while planning (2026-12-10): the spec lives under `ordering`; an item no longer on the menu is skipped with its own notice, naming the item's id; several skipped items give one notice line each; with nothing loadable the tab still switches, with an empty cart; notices clear on the next cart change; the scenarios are tested through a pure helper in `apps/web`, with no new dependency.

## Impact

- `apps/web/src/App.tsx` — owner of the cart and the active tab; passes a repeat action to `MyOrders` and holds the notices.
- `apps/web/src/components/MyOrders.tsx` — the "Repetir" button on each order.
- `apps/web/src/components/Cart.tsx` — shows the notices in the "Tu pedido" card.
- A new pure module in `apps/web/src` that turns an old order and today's menu into a cart and notices, with its tests in `apps/web/test/`.
- `apps/web/src/styles.css` — a class for the notice, using existing `:root` colours.
- No API, data, schema or dependency change. The server-side controls — prices from the menu, order acceptance rules — are untouched.
