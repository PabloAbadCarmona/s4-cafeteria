# ordering Specification

## Purpose

Lets a signed-in employee build a cart from today's menu and place it as an order, with the server deciding prices and whether the order is accepted.

## Requirements

### Requirement: An order is placed only by confirming the cart
The cart SHALL hold items from today's menu with a quantity each, priced at today's menu prices. An order SHALL be registered only when the employee confirms the cart; the cart's lines are then sent to the API, which applies its acceptance rules. When the API accepts the order, the cart SHALL be emptied and the "Mis pedidos" tab shown. This is the behaviour today, stated so that repeating an order keeps it.

#### Scenario: Confirmar registra el pedido del carrito
- **GIVEN** un empleado con 1 "Lomo saltado" en el carrito
- **WHEN** pulsa "Confirmar pedido" y la API acepta el pedido
- **THEN** se registra un pedido de 1 "Lomo saltado"
- **AND** el carrito queda vacío y ve la pestaña "Mis pedidos"

#### Scenario: El carrito usa los precios del menú de hoy
- **GIVEN** un ítem del carrito cuyo precio en el menú de hoy es distinto del que pagó en un pedido anterior
- **WHEN** el empleado ve la tarjeta "Tu pedido"
- **THEN** el subtotal usa el precio del menú de hoy

### Requirement: Repeating a previous order loads it into the cart
Each order listed in "Mis pedidos" SHALL offer a "Repetir" action. Repeating SHALL replace the cart's contents with that order's items and quantities, limited to items that are on today's menu and available, and SHALL show the "Menú del día" tab. Repeating SHALL NOT register an order; the employee confirms the cart as always.

#### Scenario: Repetir carga los ítems del pedido en el carrito
- **GIVEN** un empleado con un pedido anterior de 1 "Lomo saltado" y 2 "Chicha morada"
- **AND** el carrito vacío
- **WHEN** pulsa "Repetir" en ese pedido de "Mis pedidos"
- **THEN** ve la pestaña "Menú del día"
- **AND** la tarjeta "Tu pedido" tiene 1 "Lomo saltado" y 2 "Chicha morada"
- **AND** no se registró ningún pedido nuevo

#### Scenario: Repetir reemplaza lo que había en el carrito
- **GIVEN** un empleado con 1 "Chifles" en el carrito
- **WHEN** pulsa "Repetir" en un pedido de 1 "Lomo saltado"
- **THEN** la tarjeta "Tu pedido" tiene solo 1 "Lomo saltado"

#### Scenario: Sin pedidos no hay nada que repetir
- **GIVEN** un empleado que todavía no hizo ningún pedido
- **WHEN** abre "Mis pedidos"
- **THEN** ve "Todavía no hiciste ningún pedido." y ningún botón "Repetir"

### Requirement: Items that cannot be loaded are skipped with a notice
When a repeated order holds an item that is sold out today, or that is no longer on today's menu, that item SHALL NOT be loaded into the cart, and the employee SHALL see one notice line per skipped item: "<nombre> está agotado y no se agregó." for a sold-out item, and "<id> ya no está en el menú y no se agregó." for an item missing from the menu, naming the item's id. The notices SHALL be shown in the "Tu pedido" card.

#### Scenario: Un ítem agotado no se carga
- **GIVEN** un pedido anterior de 1 "Lomo saltado" y 1 "Alfajor"
- **AND** "Alfajor" está agotado
- **WHEN** el empleado pulsa "Repetir" en ese pedido
- **THEN** la tarjeta "Tu pedido" tiene solo 1 "Lomo saltado"
- **AND** ve el aviso "Alfajor está agotado y no se agregó."

#### Scenario: Un ítem que ya no está en el menú no se carga
- **GIVEN** un pedido anterior de 1 "Lomo saltado" y 1 ítem con id "tamal" que ya no está en el menú de hoy
- **WHEN** el empleado pulsa "Repetir" en ese pedido
- **THEN** la tarjeta "Tu pedido" tiene solo 1 "Lomo saltado"
- **AND** ve el aviso "tamal ya no está en el menú y no se agregó."

#### Scenario: Varios ítems omitidos dan un aviso cada uno
- **GIVEN** un pedido anterior de 1 "Lomo saltado", 1 "Alfajor" y 1 "Chifles"
- **AND** "Alfajor" y "Chifles" están agotados
- **WHEN** el empleado pulsa "Repetir" en ese pedido
- **THEN** la tarjeta "Tu pedido" tiene solo 1 "Lomo saltado"
- **AND** ve dos avisos: "Alfajor está agotado y no se agregó." y "Chifles está agotado y no se agregó."

#### Scenario: Si nada se puede cargar el carrito queda vacío
- **GIVEN** un empleado con 1 "Chifles" en el carrito
- **AND** un pedido anterior de 1 "Alfajor", que está agotado
- **WHEN** pulsa "Repetir" en ese pedido
- **THEN** ve la pestaña "Menú del día"
- **AND** la tarjeta "Tu pedido" está vacía
- **AND** ve el aviso "Alfajor está agotado y no se agregó."

### Requirement: Repeat notices last until the cart next changes
The notices from a repeat SHALL remain visible until the cart next changes — an item added or removed, an order placed, or another repeat — and SHALL then disappear, replaced by the new repeat's notices when the change is a repeat.

#### Scenario: Agregar un ítem quita los avisos
- **GIVEN** el empleado ve el aviso "Alfajor está agotado y no se agregó." tras repetir un pedido
- **WHEN** agrega 1 "Chicha morada" al carrito
- **THEN** ya no ve ese aviso
