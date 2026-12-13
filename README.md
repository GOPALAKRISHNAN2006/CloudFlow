# CloudFlow

**Design and Development of a Scalable Cloud-Native Workflow and Incident Management Platform Using Python FastAPI, Docker Containerization and AWS Services.**

CloudFlow is a multi-tenant SaaS operational platform enabling organizations to manage organizations, teams, projects, tasks, dynamic workflows, incidents, SLA commitments, escalations, and notifications with tenant isolation and role-based access control (RBAC).

---

## Repository Structure

```text
CloudFlow/
├── docs/
│   └── Phase_1_Requirement_Analysis_and_System_Design.md   # Complete Phase 1 architecture, schemas & Mermaid diagrams
├── cloudflow-backend/                                      # Python FastAPI modular monolith (Task 1 setup)
│   ├── app/
│   ├── migrations/
│   ├── tests/
│   └── requirements.txt
└── cloudflow-frontend/                                     # React 18 + TypeScript + Tailwind SaaS UI (Tasks 1–12)
    ├── src/
    ├── package.json
    └── vitest.config.ts
```

---

## Current Implementation Status

### Phase 1 – Requirement Analysis & System Design (`docs/`)
- Complete software architecture documentation covering functional/non-functional requirements, RBAC permission matrix, modular monolith FastAPI architecture, ER & database schema design, API module planning, Docker containerization strategy, and AWS deployment architecture (`ECS Fargate`, `ALB`, `RDS MySQL`, `S3`, `SQS`, `Lambda`, `EventBridge`, `CloudWatch`, `VPC`).

### Phase 2 – Backend (`cloudflow-backend/`)
- **Task 1 (Project Setup) Complete:** FastAPI application factory (`app/main.py`), environment-driven settings (`app/core/config.py`), CORS, request correlation middleware, centralized exception handling, and `GET /api/v1/health/live` verified with `pytest`.
- Additional business endpoints, SQLAlchemy 2.0 models, JWT authentication, and AWS/Docker configurations remain pending subsequent backend phases.

### Phase 3 – Frontend (`cloudflow-frontend/`)
- **Tasks 1–12 Implemented (Mock Data Mode):**
  1. **Project Setup:** Vite + React 18 + strict TypeScript + Tailwind CSS + TanStack Query + React Router DOM.
  2. **Design System & Layout:** Reusable primitives (`Button`, `Input`, `Select`, `Textarea`, `Badge`, `Avatar`, `Modal`, `Dropdown`, `Tooltip`, `Card`, `Table`, `Pagination`, `Skeleton`, `EmptyState`, `ConfirmDialog`, `Toast`), responsive sidebar/header shell, and persistent Light/Dark themes.
  3. **Authentication Pages:** Login, Register Organization, Forgot Password, Reset Password, and Email Verification with React Hook Form + Zod validation.
  4. **Auth State & Protected Routes:** In-memory access token store, Axios credential/refresh interceptors, `AuthContext`, `ProtectedRoute`, `PublicOnlyRoute`, `RoleProtectedRoute`, `AccessDeniedPage`, and `SessionExpiredPage`.
  5. **Role-Based Dashboards:** Dedicated views and Recharts visualizations for `SUPER_ADMIN`, `ORG_ADMIN`, `MANAGER`, and `EMPLOYEE`.
  6. **Organization, User & Team Management:** Tenant-scoped directories, invitations, roles, status transitions, and team roster management.
  7. **Project Management:** Project listing/cards, filters, pagination, project member management, activity timeline, and workflow/SLA assignment.
  8. **Task Management:** Task CRUD, unique project keys, status lifecycle transitions, drag-and-drop Kanban board, subtasks (with cycle protection), checklists, comments, and activity timeline.
  9. **Dynamic Workflow Management:** Customizable stage presentation mapped deterministically to `TaskStatus`, transition permission rules, and project-level workflow overrides.
  10. **Incident Management:** Multi-tenant incident lifecycle (`OPEN` → `ACKNOWLEDGED` → `INVESTIGATING` → `MITIGATED` → `RESOLVED` → `CLOSED`), severity/priority tracking, responder/team assignment, comments, activity logs, and metrics charts.
  11. **SLA Management & Escalation:** Deterministic `Intl.DateTimeFormat` timezone-aware SLA calculation engine supporting 24/7 mode, business hours, weekends, and holidays; SLA & escalation policies; duplicate escalation prevention; and project/incident integration.
  12. **Notification Management:** User-scoped notification center (`/notifications`), preference rules (`/notification-preferences`), synchronized Header `NotificationMenu`, simulated module-level event subscriptions, and automated mock notifications across Tasks, Projects, Workflows, Incidents, SLA, and Escalations.

> **Important Architecture Note:** Backend modules beyond `/api/v1/health/live` are not yet implemented; frontend modules operate against explicit tenant-isolated in-memory mock stores (`*_DATA_MODE = "mock"`) without live WebSockets, external email/SMS delivery, or background timers.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router DOM, Axios, TanStack Query v5, React Hook Form, Zod, Recharts, Lucide React, Vitest + React Testing Library
- **Backend:** Python, FastAPI, Pydantic, Uvicorn, Pytest (planned: SQLAlchemy 2.0, MySQL/PyMySQL, Alembic, JWT/Argon2id)
- **Target Cloud Architecture:** Docker, Amazon ECR/ECS Fargate, ALB, Amazon RDS (MySQL), Amazon S3, Amazon SQS, AWS Lambda, Amazon EventBridge, Amazon CloudWatch

---

## Getting Started

### Frontend

```bash
cd cloudflow-frontend
cp .env.example .env
npm install
npm run dev
```

#### Frontend Validation

```bash
cd cloudflow-frontend
npm run typecheck
npm run build
npm run test
```

### Backend

```bash
cd cloudflow-backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

#### Backend Tests

```bash
cd cloudflow-backend
pytest -v
```
