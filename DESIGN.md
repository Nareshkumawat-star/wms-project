# System Architecture and Engineering Design

This document details the architectural decisions, domain model, role-based workflows, failure safeguards, and engineering trade-offs of the Northwind Warehouse Management System (WMS).

---

## 1. Architectural Overview

The application follows a decoupled client-server architecture:
- **Frontend**: Single Page Application built with React 18, TypeScript, Vite, Tailwind CSS, Lucide icons, and Radix UI primitives.
- **Backend API**: Django 5.1 and Django REST Framework (DRF) exposing JSON endpoints.
- **Persistence**: SQLite (compliant with evaluator-specified `SQLITE_PATH` variable), supporting transactions for atomic load/unload operations.
- **Inter-service Communication**: REST API with Token-based authentication (`Authorization: Token <key>`). Frontend requests are either proxied locally or dispatched directly via `VITE_API_BASE_URL`.

---

## 2. Domain Model & Data Relationships

```
┌─────────────────────┐             ┌─────────────────────┐
│  WarehouseLocation  │1           0..1│      Pallet         │
│─────────────────────│─────────────│─────────────────────│
│ code (e.g. A1, B2)  │             │ pallet_number (PK/UQ│
│ row (1..5)          │             │ barcode             │
│ column (A..E)       │             │ product_name        │
│ is_transfer_point   │             │ quantity            │
└─────────────────────┘             │ status (LOAD/UNLOAD)│
                                    │ loaded_at           │
                                    │ unloaded_at         │
                                    └─────────────────────┘
┌─────────────────────┐             ┌─────────────────────┐
│       Shuttle       │             │     ActivityLog     │
│─────────────────────│             │─────────────────────│
│ identifier (SHT-01) │             │ action (LOAD/UNLOAD)│
│ status              │             │ message             │
│ battery (0..100)    │             │ actor (FK to User)  │
│ last_updated        │             │ created_at          │
└─────────────────────┘             └─────────────────────┘
```

1. **WarehouseLocation**:
   - Represents the 5×5 floor matrix (25 locations total).
   - `A1` is designated as `is_transfer_point = True`.
   - The remaining 24 locations (`A2–A5`, `B1–B5`, `C1–C5`, `D1–D5`, `E1–E5`) are storage bays.
   - Enforces a 1:1 relationship between an occupied bay and a pallet.
2. **Pallet**:
   - Represents physical stock.
   - Status transitions between `LOADED` and `UNLOADED`.
   - When unloaded, `location` is set to `null` and `unloaded_at` is stamped.
3. **Shuttle**:
   - Stores telemetry: `identifier`, `status` (`IDLE`, `IN_TRANSIT`, `CHARGING`, `MAINTENANCE`), and `battery` level.
4. **OccupancySnapshot**:
   - Stores deterministic daily historical records (`date`, `occupied`, `free`, `total`).
5. **ActivityLog**:
   - Immutable audit trail tracking who performed which operation and when.

---

## 3. Workflows and Access Control (RBAC)

The system implements Role-Based Access Control enforced at both backend API permissions (`BasePermission`) and frontend client routing (`ProtectedRoute`):

| Role | Frontend Permissions | Backend Endpoint Permissions |
|---|---|---|
| **Admin** | Full access to all views: Overview, Map, Pallets, Shuttle, Auditor Dashboard, User Management. | Allowed on all endpoints (`IsAdminRole` or authenticated). |
| **Auditor** | Read-only view of Overview, Map, Shuttle, and Auditor Dashboard (`/auditor`). Forbidden from User Management and pallet mutations. | `IsAdminOrAuditor` for audit & history endpoints. Read-only for locations and pallets. |
| **Technician** | Access to Overview, Map, Shuttle, and Pallet Management (`/pallets`). Forbidden from User Management and Auditor Dashboard. | `IsAdminOrTechnician` for pallet registration, load, and unload. |

---

## 4. Key Engineering Decisions & Failure Safeguards

### 4.1 Transient Transfer Point (`A1`)
- **Assumption**: As defined in the brief, physical hardware integration is abstracted away. Operations complete synchronously.
- **Rule**: `A1` is strictly an entry/exit transit zone. Attempting to store a pallet into `A1` triggers a validation error: `"A1 is the transfer point and cannot store pallets."`
- **Unloading**: Unloading a pallet simulates returning it to `A1` and releasing it from warehouse inventory in a single atomic step.

### 4.2 Concurrency & Atomic Operations
- When a pallet is loaded, the database transaction locks the target location using `select_for_update()` inside an `@transaction.atomic` block. This prevents race conditions where two technicians attempt to load different pallets into the same storage bay simultaneously.
- If a target location is already occupied, the request is rejected with HTTP 400 Bad Request.

### 4.3 Map Real-Time Reflection
- The brief specifies: *"show changes made in another session within five seconds while the application is active"*.
- The warehouse map queries the API on a 4-second polling cadence (`4000ms`), ensuring multi-session changes are displayed promptly without the complexity and connection churn of WebSockets.

### 4.4 Meaning of the 7-Day Occupancy History Chart
- In the **Auditor Dashboard**, the occupancy history chart visualizes daily capacity utilization ($Occupied \text{ vs } Free$ bays) across the last 7 days.
- **Daily Definition**: Each snapshot records the state at the end of the day or as updated by floor operations.
- **Compliance Rules**: Pallets stored $\ge 3\text{ days}$ are flagged with `Review required` to trigger physical inspection against prolonged holding or obsolescence.

---

## 5. Trade-offs and Limitations

1. **Short Polling vs WebSockets**:
   - *Trade-off*: A 4-second polling interval was chosen over WebSockets/SSE. This provides the requested sub-5-second synchronization with zero complex socket server infrastructure, resilience to reconnects, and simplified deployment across serverless/container hosts.
2. **Simplified Shuttle Simulation**:
   - *Trade-off*: As instructed by the brief, physical hardware signals and pathfinding animations are omitted in favor of durable database-backed telemetry.
