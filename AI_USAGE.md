# AI Usage Declaration and Technical Ownership

This document details the AI tools used during the development of the Warehouse Management System, the tasks they supported, the verification steps conducted by the engineer, and technical ownership confirmation.

---

## 1. Tools Used
- **Google Antigravity Agent** (powered by Google Gemini models).

---

## 2. Tasks Supported by AI

1. **Scaffolding & Boilerplate Generation**:
   - Generated initial Django REST Framework serializers, viewsets, and models.
   - Built modern React UI layout, Tailwind components, and responsive cards.
2. **Evaluation Compliance Checks**:
   - Cross-referenced project code against the 11 sections of the take-home specification.
   - Identified gaps in local evaluation requirements (`SQLITE_PATH`, `EVAL_*` credentials, `evaluation.json`, and Map polling interval).
3. **Playwright E2E Suite Design**:
   - Drafted non-interactive Playwright test suite covering authentication, RBAC boundaries, grid layout, pallet lifecycle, and reporting.

---

## 3. Human Verification and Quality Control

All AI-assisted outputs were systematically checked and validated:
1. **Compilation & Static Typing**:
   - Verified frontend TypeScript types with `npm run typecheck` (`tsc --noEmit`).
   - Resolved Radix UI select scroll clipping by ensuring `max-h-60` and `overflow-y-auto` viewport properties.
2. **Database Integrity & Constraints**:
   - Inspected Django migration schema, unique constraints (`pallet_number`, `barcode`), foreign key relations, and transaction locks.
3. **Automated Verification**:
   - Executed end-to-end integration tests using Chromium to verify that login, load, unload, and access protection behave as specified.
4. **Behavioral Testing**:
   - Verified that `A1` reject logic properly stops users from storing goods in the transit bay.
   - Confirmed that multi-role permissions properly protect `/auditor` and `/users` routes.

---

## 4. Technical Ownership Statement

The candidate has thoroughly reviewed, tested, and understood all committed code, backend configurations, API endpoints, and tests. The candidate is prepared to explain any design decision, navigate the codebase, diagnose issues, or implement modifications during technical interviews.
