# Restaurant OS MVP Roadmap

Restaurant OS is a SaaS platform for restaurant operations. It must support QR-code ordering, table sessions, kitchen workflow, billing, partial payments, and offline operation on the restaurant's local network.

This repository begins from the development plan in `plan de dévéloppement.docx`. Work through one phase at a time. Do not begin the next phase until the current phase passes its validation checklist and has been committed to Git.

## Product goals

- Customers scan a permanent QR code at a table and order without an account.
- Separate customer orders for the same table are linked to one table session and one consolidated bill.
- Staff, kitchen, cashier, and administrator each receive only the actions permitted by their role.
- Core service continues when Internet access is unavailable, provided the local Wi-Fi network and restaurant server remain available.
- Local events synchronize to the cloud when connectivity returns without duplicating operations or corrupting financial records.

## Target stack

| Area | Technology |
| --- | --- |
| Web app and PWA | Next.js, React, TypeScript, Tailwind CSS |
| Local business API | Express.js |
| Operational database | PostgreSQL |
| Cloud identity and SaaS services | Appwrite |
| Native Android app | React Native with Expo |
| Validation | Zod |
| Local infrastructure | Docker and Docker Compose |
| Package management | pnpm |
| Source control | Git and GitHub |

## Working rules

1. Complete only one phase at a time.
2. Define the expected result and dependencies before writing code.
3. Keep business rules out of React components; share them through packages and server-side services.
4. Verify permissions on the server, never only in the user interface.
5. Use integer minor currency units for money; never floating-point values.
6. Snapshot item name, price, and description into each order so later menu edits cannot change historical bills.
7. Test each phase locally, including the Windows computer and Android phone where applicable.
8. Fix failures before advancing, then commit the validated phase and record important decisions.

## Suggested monorepo layout

```text
apps/
  web/          Next.js web app and PWA
  api/          Express local API
  cloud/        Cloud services
  mobile/       React Native Android app
packages/
  database/     Schema, migrations, database access
  shared/       Shared utilities and types
  contracts/    API contracts and DTOs
  validations/  Zod schemas
  business/     Domain rules and use cases
  permissions/  Roles and authorization rules
  ui/           Reusable UI components
infrastructure/
  docker/
  deployment/
  monitoring/
docs/
  architecture/
  database/
  api/
  security/
  deployment/
```

## Phase 0 - Prepare the development environment

**Goal:** establish a repeatable local environment on Windows 11.

### Tasks

1. Install Docker Desktop and enable/verify virtualization and WSL 2 if Docker requires it.
2. Configure Git, Node.js LTS, and pnpm.
3. Create the Git repository and initialize the pnpm monorepo.
4. Add TypeScript configuration shared by the apps and packages.
5. Create the Next.js web application and the Express API application.
6. Start PostgreSQL through Docker Compose.
7. Create local environment-variable templates; keep secrets out of Git.
8. Add development, test, lint, build, start, and stop scripts.
9. Document the commands needed to run the stack.

### Validation gate

- Next.js starts successfully.
- Express responds to a health check.
- PostgreSQL starts in Docker and the API connects to it.
- Git is initialized and usable.
- All local services can start and stop cleanly.

**Deliverable:** a working development environment.

## Phase 1 - Database and security foundation

**Goal:** establish the protected domain model before building screens.

### Tasks

1. Design PostgreSQL schema, migrations, foreign keys, constraints, and indexes.
2. Model organizations, restaurants, locations, users, memberships, roles, permissions, devices, and audit logs.
3. Model dining tables, table sessions, menu categories, menu items, modifiers, orders, order items, bills, bill items, payments, coupons, sync events, and subscriptions.
4. Build database access utilities and transaction boundaries.
5. Implement multi-tenant data isolation.
6. Implement server-side authorization checks and input validation.
7. Use parameterized database queries and protected environment secrets.
8. Create audit records for sensitive actions.
9. Add synchronization-outbox tables and event identifiers.

### Validation gate

- One restaurant cannot read or change another restaurant's data.
- Database constraints prevent inconsistent relationships.
- Roles genuinely restrict server actions.
- Financial operations obey the defined transaction constraints.

**Deliverable:** secure domain database and migration set.

## Phase 2 - Authentication and administration

**Goal:** let a restaurant owner configure a protected workspace.

### Tasks

1. Implement sign-in, sign-out, session lifecycle, and account protection.
2. Create restaurant setup and establishment settings.
3. Build employee creation/invitation and membership management.
4. Implement role assignment and permission management.
5. Add user profile and basic administration screens.
6. Plan local session expiry and device revocation so authorized staff can operate during cloud outages.

### Validation gate

- An owner can sign in and configure a restaurant.
- The owner can add employees.
- Each role sees and can perform only its intended actions.

**Deliverable:** usable administration area.

## Phase 3 - Tables, QR codes, and digital menu

**Goal:** expose a responsive public menu for each restaurant table.

### Tasks

1. Build table management.
2. Generate permanent QR codes associated with the correct restaurant and table.
3. Build menu categories, items, photos, prices, modifiers, and availability controls.
4. Publish a public customer menu that does not require an account.
5. Make the menu responsive for phones, tablets, and desktop.

### Validation gate

- An administrator creates a table and QR code on the computer.
- An Android phone scans the code and opens the correct menu.
- Customers can browse items on multiple screen sizes.

**Deliverable:** operational digital menu.

## Phase 4 - Cart and customer ordering

**Goal:** allow customers to place reliable, independent orders.

### Tasks

1. Build cart management, quantities, modifiers, notes, order type, desired payment method, promotions, and totals.
2. Create a table session from the QR-code context when needed.
3. Create independent orders linked to the active table session.
4. Recalculate prices and totals on the server.
5. Prevent duplicate submissions through request/event identifiers.
6. Preserve order snapshots and an immutable order history.

### Validation gate

- Multiple customers can order independently from the same table.
- Every order is linked to the correct table session.
- Server-calculated totals are correct.
- Repeated submission does not create a duplicate order.

**Deliverable:** complete customer ordering flow.

## Phase 5 - Staff orders and kitchen workflow

**Goal:** make orders actionable for servers and the kitchen.

### Tasks

1. Build the staff order board and active-table/session views.
2. Build the Kitchen Display System for tablet and desktop.
3. Show table, items, quantities, and special instructions.
4. Define and implement order status transitions, including accepted, preparing, ready, served, and cancelled.
5. Add internal notifications and a traceable status history.
6. Enforce the permissions for staff and kitchen users.

### Validation gate

- A mobile customer order appears on the computer.
- Kitchen receives the order with complete details.
- Status changes appear to the relevant staff.
- Cancelled orders remain traceable.

**Deliverable:** working order-to-kitchen circuit.

## Phase 6 - Billing and payments

**Goal:** record restaurant revenue safely and accurately.

### Tasks

1. Create a consolidated bill for each table session.
2. Add all linked orders to the bill while preserving their individual history.
3. Support partial and full payments.
4. Support cash, MTN Mobile Money, and Orange Money.
5. Build manual payment registration with amount, method, optional reference, and authorized confirmation.
6. Add automated-payment integration only through provider callbacks that validate transaction reference, amount, currency, and idempotency.
7. Handle correction/refund operations through explicit, permissioned records; never silently edit confirmed transactions.

### Validation gate

- Bill balance is correct after every payment.
- Partial payments are calculated correctly.
- A bill cannot become paid before confirmed payments cover the full amount.
- Duplicate payments are detected.
- Confirmed financial records cannot be silently changed.

**Deliverable:** reliable billing and payment management.

## Phase 7 - Local server and offline mode

**Goal:** prove the restaurant can operate on its local Wi-Fi without Internet.

### Tasks

1. Run the Express API and PostgreSQL on the Windows development computer as the first local server.
2. Expose the menu and API safely on the local network.
3. Connect the Android phone to the same Wi-Fi network.
4. Verify local menu access, orders, table sessions, kitchen operations, billing, and payment recording.
5. Add local-device/session management and recovery after service restart.
6. Document the local IP-address access procedure and browser-security requirements.

### Validation gate

1. Start the server on the computer and open the menu from Android.
2. Place an order and confirm it reaches the computer.
3. Disconnect Internet while keeping Wi-Fi active.
4. Place another order and verify it arrives locally.
5. Restore Internet and verify that no operation was lost.

**Deliverable:** first demonstration of hybrid local operation.

## Phase 8 - Cloud services and synchronization

**Goal:** connect the local restaurant system to the SaaS platform without weakening offline reliability.

### Tasks

1. Configure Appwrite/cloud identity, organizations, installations, subscriptions, backups, and monitoring.
2. Implement a transactional outbox: each local change creates a durable sync event with a unique identifier.
3. Process events idempotently and detect duplicates.
4. Preserve ordering for related entities and retain unsynchronized events.
5. Implement automatic retry and resume after reconnection.
6. Define explicit conflict handling; do not apply last-write-wins to financial records.

### Validation gate

- Events reach the cloud.
- Replayed events do not duplicate data.
- Local data remains available while cloud access is unavailable.
- Synchronization resumes after reconnection.
- Financial data remains consistent.

**Deliverable:** functioning local/cloud synchronization.

## Phase 9 - User interface finish and PWA

**Goal:** make the web product clear, professional, accessible, and installable.

### Tasks

1. Establish the design system and navigation patterns.
2. Refine responsive layouts for desktop, tablet, and mobile.
3. Add loading, error, empty, and notification states.
4. Configure PWA manifest, icons, installation, and offline-friendly behavior.
5. Improve accessibility and performance.
6. Test supported browsers and screen sizes.

### Validation gate

- No major layout overflow occurs.
- Buttons and navigation are usable and consistent.
- The web app is comfortable on computer, tablet, and phone.
- PWA installation is tested on compatible devices.

**Deliverable:** polished MVP web application.

## Phase 10 - Native Android application

**Goal:** provide a true mobile app after web APIs and domain contracts are stable.

### Tasks

1. Create the Expo/React Native app.
2. Reuse existing API contracts, validations, domain rules, and permissions.
3. Implement staff authentication, tables, orders, statuses, notifications, and local-server connection.
4. Add offline/network-loss handling appropriate to mobile use.
5. Design for Android-sized screens.

### Validation gate

- The app installs on the Android test phone.
- It connects to the local network/server.
- Authorized users can view and update orders and sessions.
- Permissions and connection-loss behavior work correctly.

**Deliverable:** testable Android application.

## Phase 11 - Deployment and pilot launch

**Goal:** prepare one real restaurant pilot safely.

### Tasks

1. Deploy cloud services, domain, HTTPS, Appwrite, and PostgreSQL.
2. Create production Docker Compose for the restaurant's local server/mini-PC.
3. Configure automatic backups, monitoring, logs, and error handling.
4. Document installation, updates, restoration, and subscription management.
5. Complete final testing with pilot data and devices.

### Validation gate

- The system can be installed on a mini-PC.
- It starts automatically, is monitored, backed up, and updateable.
- Updates do not lose data.
- All MVP acceptance scenarios below pass.

**Deliverable:** deployed MVP ready for a first restaurant.

## Test continuously

Run these tests throughout development, not just at the end:

- Windows computer and Android phone communicate on the same Wi-Fi.
- Android reaches the application using the computer's local IP address.
- Orders created on Android appear on the computer.
- Order status updates propagate to the appropriate views.
- Internet loss does not break local ordering while Wi-Fi remains active.
- Server restart and reconnection do not lose data or create duplicates.
- Role checks and restaurant isolation are tested at the API layer.

## MVP final acceptance scenarios

1. **Customer order:** scan QR code, browse menu, add items/notes, submit, and see the order appear.
2. **Shared table:** multiple customers create separate orders that are consolidated into one session and bill.
3. **Kitchen:** kitchen sees full order details and staff see status changes.
4. **Payments:** a bill can receive multiple payments and remains accurate until fully confirmed.
5. **Offline mode:** with Internet off and Wi-Fi on, orders and kitchen continue; data syncs after reconnection.
6. **Security:** unauthorized actions fail, restaurants cannot access each other's data, and only authorized users confirm payments.
7. **Multiple devices:** web app works on Windows, Android, tablet, and supported browsers.
8. **Deployment:** the mini-PC installation can start, recover, back up, monitor, and update without losing data.

## Documentation to maintain

- Technical architecture
- Database schema
- API documentation
- Security documentation
- Synchronization protocol
- Development guide
- Installation guide
- Deployment guide
- Technical decision log

## Current next action

Start Phase 0. The first milestone is a Next.js application, an Express API, and PostgreSQL running locally, accessible from both the Windows computer and an Android phone connected to the same Wi-Fi network.
