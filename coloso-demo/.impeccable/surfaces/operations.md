---
version: 1
slug: operations
primary_target: src/Operations.jsx
related_targets: [src/OperationsSales.jsx, src/OperationsAdmin.jsx, src/OperationsWarehouse.jsx, src/OperationsDocuments.jsx, src/operations.css]
---

# Operación interna por perfil

Mode: Operate. User correction 2026-10-21: replace shared station tabs with separate areas. Adiela takes orders; Administration reviews and releases; Warehouse owns storage locations and packaging. Preserve white/silver/iris and Archivo from DESIGN.md. No theatrical animation in operational tasks.

Each role has a dedicated shell and navigation. Profile selection is outside the working area, explicitly a demo mechanism. Sales retains the paper order's customer fields, references, sizes, quantities and values. Administration uses a dense allocation table with cuts/base/final code and sends the same order to Warehouse. Warehouse sees only released orders, recipients, locations, progress, large size controls and shortage reports; no prices or sales navigation.

Touch controls are at least 44px; mouse/keyboard inputs remain native. Mobile turns the rail into horizontal navigation and packing rows into stacked controls. The document preview retains a printable A4 layout. Local profile guards are not production authentication. Save existing demo data through v1-to-v2 migration.

Validation: 2026-10-21 role handoff browser test, desktop/mobile/tablet screenshots, print PDF (one page), stock and role reducer tests. Scope excludes production auth, shared server database, automatic sending and electronic invoicing.

Update: the 7044 sheet is a reference distribution worksheet, not a single customer's packing slip. Warehouse now starts with reference tabs and a matrix: invoices/clients as rows, sizes as columns. Each cell edits exactly one order/reference/size. Column totals derive from order lines. Order-level packing remains available to check all references and dispatch the whole client's package. Volume examples include four distinct fictional stores, three references per order, and explicit simulated stock entries balancing their reservations. Order copies spell out quantities per size. Navigation animation forms the measured Crazy Kids logo and expands it radially, respecting reduced motion.

2026-10-28 update: Sales owns review/release (user confirmed). The admin profile is now Corte y producción, with no order navigation. Independent cuts conserve quantities by size, support internal CK versus external maquila, and assignments advance independently. Final references/colors/finishes are defined at termination and retain supplier-specific rates. Warehouse classifies receipts into good, repair and promotion. Only good or corrected units enter regular stock; accounts remain blocked until the entire assignment is received without imperfects (user confirmed correction before payment). Production samples and legacy receipts migrate once without changing prior stock. Order terminology replaces invoice; explicit line color reaches warehouse and PDF. Incomplete orders remain reserved and packable while issues block dispatch.


4 noviembre: siguiente responsable y acción visibles; inventario por referencia/color/talla con clasificación de saldos sin color; recorrido de práctica de 11 pasos con respaldo local y restauración. Estados de producción, recepción y cuenta diferenciados; cantidades de bloqueo explícitas.
