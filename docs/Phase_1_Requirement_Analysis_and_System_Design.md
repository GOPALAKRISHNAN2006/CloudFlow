# CloudFlow – Phase 1: Requirement Analysis and System Design

**Project Title:** Design and Development of a Scalable Cloud-Native Workflow and Incident Management Platform Using Python FastAPI, Docker Containerization and AWS Services  
**Project Name:** CloudFlow  
**Phase:** Phase 1 – Requirement Analysis and System Design  
**Status:** Draft for Academic & Architectural Review  

---

## Table of Contents

1. [Project Overview and Introduction](#1-project-overview-and-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Existing System Analysis and Its Limitations](#3-existing-system-analysis-and-its-limitations)
4. [Proposed System and Advantages](#4-proposed-system-and-advantages)
5. [Project Objectives](#5-project-objectives)
6. [Project Scope](#6-project-scope)
7. [Functional Requirements](#7-functional-requirements)
8. [Non-Functional Requirements](#8-non-functional-requirements)
9. [Identification of Actors and Their Responsibilities](#9-identification-of-actors-and-their-responsibilities)
10. [User Roles and Permission Matrix](#10-user-roles-and-permission-matrix)
11. [Detailed Module Descriptions](#11-detailed-module-descriptions)
12. [Use-Case Diagrams and Descriptions](#12-use-case-diagrams-and-descriptions)
13. [System Architecture Design](#13-system-architecture-design)
14. [Database Entity Identification and Relationships](#14-database-entity-identification-and-relationships)
15. [Initial Database Schema](#15-initial-database-schema)
16. [API Module Planning](#16-api-module-planning)
17. [Security Requirements](#17-security-requirements)
18. [AWS Deployment Architecture](#18-aws-deployment-architecture)
19. [Docker Containerization Strategy](#19-docker-containerization-strategy)
20. [Testing Strategy](#20-testing-strategy)
21. [Project Limitations and Future Enhancements](#21-project-limitations-and-future-enhancements)

---

## 1. Project Overview and Introduction

Modern software engineering teams, IT operations units, and enterprise service desks rely on structured execution pipelines to deliver projects, enforce approval governance, and resolve production incidents within contractual Service Level Agreements (SLAs). In practice, organizations frequently fragment these responsibilities across disconnected tools: spreadsheets or Kanban boards for task tracking, email threads for change approvals, standalone ticketing tools for incident response, and manual scripts for SLA compliance reporting. This fragmentation leads to operational blind spots, delayed incident escalation, inconsistent audit trails, and high licensing overhead.

**CloudFlow** is a centralized, multi-tenant, cloud-native Workflow and Incident Management Platform designed to unify project execution, configurable state-machine workflows, approval gates, incident lifecycle tracking, SLA monitoring, real-time collaboration, and operational analytics inside a single cohesive web application.

From a software engineering standpoint, CloudFlow is architected using a **React.js + TypeScript + Tailwind CSS** Single Page Application (SPA) frontend and a **Python FastAPI + SQLAlchemy 2.0 + Pydantic** backend backed by **Amazon RDS (MySQL 8.0)**. To balance rapid academic/MVP delivery with long-term cloud scalability, the backend follows a **Modular Monolith** architecture—organizing business domains into strictly isolated internal modules with explicit service contracts—so that high-load subsystems (such as SLA evaluation, notifications, or analytics) can later be extracted into independent microservices without rewriting core domain logic.

For cloud-native scalability and operational resilience, CloudFlow is containerized using **Docker** and **Docker Compose**, stored in **Amazon ECR**, and deployed onto **Amazon ECS with AWS Fargate** behind an **Application Load Balancer (ALB)** with **ECS Auto Scaling**. Heavy or asynchronous workloads—such as notification dispatch, SLA breach evaluation, and report exports—are offloaded to **Amazon SQS**, **Amazon EventBridge**, and **AWS Lambda**, while binary attachments are stored securely in **Amazon S3** using pre-signed URLs.

---

## 2. Problem Statement

Growing technology teams and multi-department organizations face four recurring operational and architectural challenges when managing daily workflows and production incidents:

1. **Tool Sprawl and Context Switching:** Tasks, approvals, and incident tickets often live in separate tools without shared project, team, or workflow context, forcing engineers and managers to manually correlate incident root causes back to project deliverables.
2. **Rigid, Non-Customizable Workflows:** Many lightweight task trackers hardcode static statuses (e.g., *To Do*, *In Progress*, *Done*), preventing organizations from enforcing custom multi-stage transitions, role-restricted transitions, or mandatory approval checkpoints.
3. **Reactive SLA Management:** Without automated, time-driven SLA tracking and escalation alerts, critical severity (`SEV-1` / `SEV-2`) incidents frequently breach response or resolution targets before managers are notified.
4. **Lack of Tenant Isolation and Governance in Self-Hosted Tools:** Organizations managing multiple business units or client workspaces often struggle to maintain strict tenant data isolation, Role-Based Access Control (RBAC), and immutable audit logging within a single scalable cloud deployment.

Therefore, there is a need for a unified, multi-tenant, cloud-native platform that combines configurable workflow governance, automated SLA-backed incident management, real-time notifications, and verifiable auditability on a scalable AWS container architecture.

---

## 3. Existing System Analysis and Its Limitations

Organizations typically adopt one of three existing approaches, each exhibiting notable architectural or operational limitations:

| Existing Approach | Typical Examples | Key Strengths | Observed Limitations |
| :--- | :--- | :--- | :--- |
| **Spreadsheets & Chat Tools** | Excel, Google Sheets, Slack/Teams threads | Zero setup cost; flexible ad-hoc entry | No RBAC, no workflow state validation, no SLA timers, no audit logs, poor concurrency |
| **Point Task Trackers** | Trello, basic Kanban boards | Intuitive UI; fast task creation | Static workflows; lacks incident severity/SLA policies, approval gates, and enterprise audit trails |
| **Heavyweight Enterprise Suites** | Jira + Opsgenie + ServiceNow | Deep enterprise features; mature ecosystems | High per-seat cost; steep configuration complexity; separate billing/data silos between tasks and incidents |
| **Monolithic Legacy Ticketing** | Self-hosted PHP/Java ticketing tools | Full data ownership; single deployment | Tightly coupled codebases; difficult to scale horizontally; lacks cloud-native async queues and S3 offloading |

### Summary of Core Gaps in Existing Systems

- **Weak Coupling Between Projects and Incidents:** Incidents are rarely linked to the underlying projects, teams, and remediation tasks within one relational schema.
- **Synchronous Bottlenecks:** Legacy tools process email alerts, file uploads, and SLA checks synchronously inside web request threads, degrading API responsiveness under load.
- **Hard-to-Evolve Monoliths:** Traditional monoliths lack module boundaries, making future extraction of high-throughput components risky.

---

## 4. Proposed System and Advantages

CloudFlow addresses these limitations through a cloud-native, multi-tenant platform built with strict modular boundaries and asynchronous AWS cloud primitives.

### Key Architectural & Functional Advantages

1. **Unified Multi-Tenant Workspace:** Every organization operates within a logically isolated tenant boundary (`organization_id`) supporting its own teams, projects, custom workflows, SLA policies, roles, and audit trail.
2. **Dynamic Workflow & Approval Engine:** Organizations define custom states and directed transitions for both tasks and incidents, including role constraints and mandatory approval requests before sensitive transitions execute.
3. **Automated SLA Enforcement:** Incident creation automatically binds an active SLA policy based on severity. Scheduled **EventBridge + AWS Lambda** workers continuously evaluate approaching and breached response/resolution deadlines without blocking FastAPI API threads.
4. **Real-Time & Asynchronous Dual-Channel Notifications:** Online users receive instant updates over authenticated **FastAPI WebSockets**, while durable background delivery (e.g., email/alerts/digest jobs) is decoupled via **Amazon SQS** and **AWS Lambda**.
5. **Zero-Proxy Binary Storage:** File attachments upload directly from the browser to **Amazon S3** via short-lived pre-signed URLs, eliminating memory and bandwidth pressure on backend containers.
6. **Modular Monolith Readiness:** Clean domain boundaries in FastAPI allow the project to ship reliably as a single deployable container image during Phase 2 while preserving clean seams for future microservice extraction.
7. **Elastic Cloud Infrastructure:** **ECS Fargate + ALB + Auto Scaling** ensures high availability across Availability Zones without managing underlying EC2 servers.

---

## 5. Project Objectives

The primary and secondary objectives of CloudFlow are defined to be measurable and verifiable:

1. **Multi-Tenant Isolation:** Implement strict organization-level data isolation across database queries, API endpoints, WebSocket channels, and S3 object key prefixes (`orgs/{organization_id}/...`).
2. **Role-Based Access Control (RBAC):** Enforce granular permissions across system-defined and organization-scoped roles (`Org Admin`, `Project Manager`, `Team Lead`, `Member / Engineer`, `Incident Responder`, `Viewer`).
3. **Configurable Workflow & Approval Governance:** Enable organizations to model custom workflow state machines (`workflow_states` and `workflow_transitions`) with optional approval gates (`approval_requests`).
4. **End-to-End Incident & SLA Lifecycle:** Provide structured incident triage (`SEV-1` to `SEV-4`), automated SLA deadline calculation (`response_due_at`, `resolution_due_at`), and automated breach detection.
5. **Real-Time Collaboration:** Deliver sub-second in-app notifications via WebSockets alongside persistent notification feeds and threaded comments on tasks and incidents.
6. **Operational Visibility & Compliance:** Provide interactive dashboards (incident MTTR, SLA compliance rate, task throughput) and an append-only audit log capturing critical mutations.
7. **Cloud-Native Deployment & DevOps:** Package the full stack with Docker multi-stage builds and design an AWS production topology using ECR, ECS Fargate, ALB, RDS MySQL, S3, SQS, EventBridge, Lambda, and CloudWatch.

---

## 6. Project Scope

To keep the final-year project focused, high-quality, and deliverable within academic timelines, the scope is explicitly bounded.

### 6.1 In-Scope Features

- Multi-tenant organization registration, workspace switching/membership, and tenant-scoped settings.
- JWT-based authentication (access + refresh token rotation) and RBAC authorization.
- Team management, project management, and hierarchical task tracking (tasks & subtasks).
- Dynamic workflow builder (custom states, transitions, role guards, and approval requests).
- Incident management with severity classification, state transitions, assignee routing, and root-cause summaries.
- Automated SLA policy configuration, SLA clock tracking, and scheduled breach evaluation via EventBridge/Lambda + SQS.
- Real-time in-app notifications via WebSockets and asynchronous alert processing via SQS.
- Secure file attachments via S3 pre-signed URLs with metadata verification in MySQL.
- Operational analytics dashboards (KPIs, SLA compliance, workload breakdown) and CSV report export.
- Immutable audit logging for security, governance, and compliance events.
- Containerized local development (Docker Compose) and AWS ECS Fargate deployment architecture.

### 6.2 Out-of-Scope Features (Phase 1 / MVP Boundary)

- Enterprise SAML 2.0 / OIDC external SSO federation (deferred to future enhancements).
- Automated billing, payment gateway integration, and subscription invoicing.
- Native iOS/Android mobile applications (responsive web UI only).
- AI/LLM-based automatic incident root-cause prediction or chatbot triage.
- Custom third-party marketplace plugins or bidirectional Jira/GitHub sync.
- Multi-region active-active RDS database replication.

---

## 7. Functional Requirements

| Req ID | Module | Requirement Title | Description | Priority |
| :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Authentication & Authorization | User Registration & Login | Users shall register and authenticate using email and password, receiving signed JWT access and refresh tokens. | Must Have |
| **FR-02** | Authentication & Authorization | Token Refresh & Logout | Users shall rotate refresh tokens and revoke active sessions upon logout. | Must Have |
| **FR-03** | Authentication & Authorization | RBAC Enforcement | Every API endpoint shall verify the authenticated user's organization role and required permission code before executing business logic. | Must Have |
| **FR-04** | Multi-Tenant Organization | Organization Onboarding | An authenticated user or admin shall create a new organization tenant with default roles, default workflows, and default SLA policies seeded automatically. | Must Have |
| **FR-05** | Multi-Tenant Organization | Tenant Isolation | All domain queries and mutations shall be strictly scoped to the active `organization_id` from the authenticated context. | Must Have |
| **FR-06** | User & Team Management | Member Invitation & Role Assignment | Org Admins shall invite/add users to the organization, assign roles, and activate or suspend memberships. | Must Have |
| **FR-07** | User & Team Management | Team Creation & Membership | Org Admins and Project Managers shall create teams, assign a team lead, and add/remove organization members from teams. | Must Have |
| **FR-08** | Project Management | Project Lifecycle CRUD | Authorized users shall create, view, update, and archive projects with unique project key prefixes (e.g., `CF`), target dates, and owning teams. | Must Have |
| **FR-09** | Task Management | Task & Subtask Management | Users shall create tasks under projects, assign owners, set priority/due dates, log comments, and link parent/child subtasks. | Must Have |
| **FR-10** | Task Management | Workflow-Driven Task Transition | Users shall transition tasks only along valid `workflow_transitions` defined for the task's assigned workflow. | Must Have |
| **FR-11** | Dynamic Workflow Management | Custom Workflow Definition | Org Admins and Project Managers shall create workflows for `task` or `incident` entities, defining states (initial/terminal/category) and allowed transitions. | Must Have |
| **FR-12** | Dynamic Workflow Management | Transition Approval Gates | When a workflow transition has `requires_approval = true`, attempting the transition shall generate a pending `approval_request` instead of immediately changing state until approved by an authorized approver. | Must Have |
| **FR-13** | Incident Management | Incident Reporting & Triage | Users shall report incidents with severity (`SEV-1` to `SEV-4`), optional project link, description, and initial state. | Must Have |
| **FR-14** | Incident Management | Incident Lifecycle & RCA | Responders shall acknowledge, assign, transition, resolve, and record a root-cause summary (`root_cause_summary`) before closing an incident. | Must Have |
| **FR-15** | SLA Tracking | SLA Policy Management | Org Admins shall configure SLA response and resolution thresholds (in minutes) per incident severity level. | Must Have |
| **FR-16** | SLA Tracking | Automated SLA Record & Breach Detection | Creating an incident shall automatically create an `sla_records` entry; a scheduled background evaluator shall detect overdue response/resolution clocks and emit breach alerts via SQS. | Must Have |
| **FR-17** | Real-Time Notifications | WebSocket Push & Notification Feed | Online users shall receive instant notification payloads over WebSockets upon task assignment, approval decisions, incident creation, and SLA breaches, while also persisting notifications in MySQL for offline viewing and read-status tracking. | Must Have |
| **FR-18** | File Management | S3 Pre-Signed Upload & Download | Users shall request pre-signed S3 upload URLs, upload attachments directly to S3, confirm upload completion, and download authorized files via time-limited pre-signed GET URLs. | Must Have |
| **FR-19** | Analytics & Reporting | Operational KPI Dashboard & Export | Managers and Admins shall view aggregated metrics (open/resolved tasks, incidents by severity, SLA compliance %, MTTR) and trigger asynchronous or on-demand CSV report exports. | Should Have |
| **FR-20** | Audit Logging | Immutable Activity Audit Trail | Critical actions (auth events, role changes, workflow updates, approvals, incident transitions, file deletions) shall be recorded in an append-only `audit_logs` table searchable by Org Admins. | Must Have |

---

## 8. Non-Functional Requirements

| Req ID | Category | Requirement | Target Metric / Verification Standard |
| :--- | :--- | :--- | :--- |
| **NFR-01** | Performance | API Latency | 95th percentile (`p95`) response time under `250 ms` for standard CRUD queries and `500 ms` for filtered list endpoints under normal load. |
| **NFR-02** | Performance | WebSocket Delivery | In-app notifications delivered to connected WebSocket clients within `1 second` of event persistence. |
| **NFR-03** | Scalability | Horizontal Container Scaling | FastAPI application tier must be stateless for REST requests so ECS Auto Scaling can scale from 2 to 10+ Fargate tasks seamlessly. |
| **NFR-04** | Availability | Service Uptime & Resilience | Target `99.5%` uptime in AWS deployment via multi-AZ ALB routing, at least 2 Fargate tasks in production mode, and RDS Multi-AZ standby capability. |
| **NFR-05** | Security | Encryption in Transit & at Rest | All external HTTP/WS traffic enforced over TLS 1.2+ at ALB; passwords hashed with Argon2id/bcrypt; RDS MySQL and S3 buckets encrypted at rest (AWS KMS / AES-256). |
| **NFR-06** | Security | Multi-Tenant Data Isolation | Zero cross-tenant data leakage; verified via automated integration tests attempting cross-org resource access (`403`/`404`). |
| **NFR-07** | Reliability | Asynchronous Fault Tolerance | Failed SQS background jobs retried up to 3 times before routing to a Dead-Letter Queue (DLQ) with CloudWatch alarm notification. |
| **NFR-08** | Maintainability | Modular Code Architecture | Strict separation of `router`, `service`, `repository`, `schemas`, and `models` inside each domain module; `ruff` / `mypy` / `pytest` automated checks. |
| **NFR-09** | Observability | Structured Logging & Metrics | JSON-formatted structured logs including `request_id`, `organization_id`, and `user_id` shipped to Amazon CloudWatch Logs. |
| **NFR-10** | Portability | Environment Parity | Identical Docker images used across local Docker Compose development and AWS ECS Fargate staging/production deployments. |

---

## 9. Identification of Actors and Their Responsibilities

CloudFlow interacts with five human actor roles and two system/automated actors:

| Actor | Type | Primary Responsibilities |
| :--- | :--- | :--- |
| **Organization Admin** | Human (Tenant Root) | Configures organization settings, manages member invitations and RBAC role assignments, defines teams, configures custom workflows and SLA policies, views full analytics, and audits organization logs. |
| **Project Manager** | Human | Creates and oversees projects, assigns teams, configures project-level workflows, reviews/approves gated workflow transitions, monitors task progress, and tracks operational KPIs. |
| **Team Lead** | Human | Coordinates team members, triages and assigns tasks/incidents within their team, approves team-level workflow requests, and monitors workload distribution. |
| **Engineer / Member** | Human | Executes assigned tasks and subtasks, updates task progress via workflow transitions, comments on items, uploads supporting files, and reports incidents. |
| **Incident Responder** | Human | Triages incoming incidents, acknowledges alerts (stopping SLA response clock), conducts investigation, updates incident workflow states, records Root Cause Analysis (RCA), and resolves/closes incidents. |
| **Viewer (Auditor / Stakeholder)** | Human (Read-Only) | Views authorized project statuses, incident summaries, analytics dashboards, and downloadable reports without modifying operational data. |
| **SLA & Notification Worker** | System Actor (AWS EventBridge + Lambda + SQS) | Periodically evaluates active `sla_records` against current UTC timestamps, flags breached SLAs, and dispatches asynchronous email/alert notifications from SQS queues. |

---

## 10. User Roles and Permission Matrix

Authorization in CloudFlow uses **Organization-Scoped RBAC**. Permissions follow a `<resource>:<action>` naming convention. Each organization is seeded with 6 standard roles, and Org Admins may customize role permissions if required.

| Module / Capability | Permission Code | Org Admin | Project Manager | Team Lead | Engineer / Member | Incident Responder | Viewer |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Organization** | `org:manage` | Yes | No | No | No | No | No |
| **Users & Roles** | `user:invite`, `role:assign` | Yes | No | No | No | No | No |
| **Teams** | `team:manage` | Yes | Yes | Own Team | No | No | No |
| **Projects (Write)** | `project:create`, `project:update` | Yes | Yes | No | No | No | No |
| **Projects (Read)** | `project:read` | Yes | Yes | Yes | Yes | Yes | Yes |
| **Tasks (Create/Edit)** | `task:create`, `task:update` | Yes | Yes | Yes | Own / Assigned | Yes | No |
| **Tasks (Delete)** | `task:delete` | Yes | Yes | No | No | No | No |
| **Workflows (Config)** | `workflow:manage` | Yes | Yes | No | No | No | No |
| **Workflows (Transition)** | `workflow:transition` | Yes | Yes | Yes | Yes | Yes | No |
| **Approvals (Decide)** | `approval:decide` | Yes | Yes | Yes | No | Team Lead/Mgr only | No |
| **Incidents (Report)** | `incident:create` | Yes | Yes | Yes | Yes | Yes | No |
| **Incidents (Respond/Resolve)** | `incident:manage` | Yes | Yes | Yes | No | Yes | No |
| **SLA Policies** | `sla:manage` | Yes | No | No | No | No | No |
| **Files (Upload/Download)** | `file:upload`, `file:read` | Yes | Yes | Yes | Yes | Yes | Read Only |
| **Files (Delete)** | `file:delete` | Yes | Yes | Own Files | Own Files | Own Files | No |
| **Analytics & Exports** | `analytics:read`, `report:export` | Yes | Yes | Yes | Limited | Yes | Yes |
| **Audit Logs** | `audit:read` | Yes | No | No | No | No | No |

> [!NOTE]
> **Ownership & Role Guard Composition:** Even when a role grants `workflow:transition`, individual `workflow_transitions` can optionally specify `allowed_role_id` to restrict sensitive transitions (such as moving an incident from *Resolved* to *Closed*, or a task from *In Review* to *Deployed*) to senior roles.

---

## 11. Detailed Module Descriptions

CloudFlow's backend is structured as a **12-module Modular Monolith** inside `app/modules/`. Each module encapsulates its own models, Pydantic schemas, repository queries, business services, and FastAPI routers.

### 11.1 Authentication and Authorization Module (`auth`)
- **Purpose:** Handles user identity verification, credential security, token lifecycle, and RBAC permission validation.
- **Key Mechanisms:**
  - Password hashing using **Argon2id** (via `passlib` / `pwdlib`).
  - Short-lived **JWT Access Tokens** (15 minutes) carrying `sub` (user ID), `org_id` (active organization), `role_id`, and `jti`.
  - Stateful **Refresh Tokens** (7 days) stored as SHA-256 hashes in `refresh_tokens` to support rotation, reuse detection, and explicit revocation.
  - FastAPI dependency injection (`require_permission("incident:manage")`) to enforce RBAC declaratively on every route.

### 11.2 Multi-Tenant Organization Management Module (`organizations`)
- **Purpose:** Manages tenant lifecycle, workspace metadata, default resource seeding, and tenant isolation context.
- **Key Mechanisms:**
  - Atomic onboarding workflow: creating an organization provisions default roles, default Task & Incident workflows, and baseline `SEV-1` through `SEV-4` SLA policies inside one database transaction.
  - Tenant resolution middleware/dependency extracts `org_id` from the verified JWT (and validates `X-Organization-ID` header if multi-org switching is used) so users can belong to multiple organizations while accessing only one isolated tenant context per request.

### 11.3 User and Team Management Module (`users_teams`)
- **Purpose:** Manages user profiles, organization memberships, team hierarchies, and team leads.
- **Key Mechanisms:**
  - Supports many-to-many relationships between `users` and `organizations` via `organization_members`.
  - Organizes members into functional `teams` (e.g., *Platform SRE*, *Backend API*, *Security*) to streamline project ownership and incident escalation routing.

### 11.4 Project Management Module (`projects`)
- **Purpose:** Provides structural containers for deliverables, milestones, and team ownership.
- **Key Mechanisms:**
  - Each project carries a unique per-organization `key_prefix` (e.g., `CORE`, `PAY`) used to generate human-readable identifiers like `CORE-104` for tasks.
  - Tracks project status (`planned`, `active`, `on_hold`, `completed`, `archived`), owning team, and target timelines.

### 11.5 Task Management Module (`tasks`)
- **Purpose:** Manages operational work items, subtasks, assignees, priorities, due dates, and threaded discussions.
- **Key Mechanisms:**
  - Supports parent-child subtask hierarchies via self-referencing `parent_task_id`.
  - Binds each task to a `workflow_id` and `current_state_id`, forbidding arbitrary status string overwrites—all status changes must pass through the Dynamic Workflow Engine.
  - Supports internal and public comments (`comments` table) and file attachments.

### 11.6 Dynamic Workflow Management Module (`workflows`)
- **Purpose:** Powers customizable state machines and approval gates for both tasks and incidents.
- **Key Mechanisms:**
  - Defines reusable workflow templates per organization and `entity_type` (`task` or `incident`).
  - `workflow_states` classify states into standardized semantic categories (`todo`, `in_progress`, `review`, `done`, `cancelled`) so analytics dashboards remain consistent even when organizations rename states (e.g., *QA Verification* vs *Peer Review*).
  - `workflow_transitions` define valid directed edges (`from_state_id` -> `to_state_id`), optional `allowed_role_id`, and `requires_approval`.
  - If `requires_approval` is enabled, executing a transition creates an `approval_requests` record and notifies eligible approvers; upon approval, the engine automatically completes the state transition.

### 11.7 Incident Management Module (`incidents`)
- **Purpose:** Tracks production outages, security events, and service degradations from detection through resolution and post-mortem.
- **Key Mechanisms:**
  - Classifies incidents by severity (`SEV-1` Critical, `SEV-2` High, `SEV-3` Medium, `SEV-4` Low).
  - Generates sequential per-organization incident codes (e.g., `INC-2041`).
  - Links optionally to an impacted `project_id` and captures timestamps (`acknowledged_at`, `resolved_at`, `closed_at`) plus `root_cause_summary`.
  - Integrates directly with the SLA Tracking module upon creation, acknowledgment, and resolution.

### 11.8 SLA Tracking Module (`sla`)
- **Purpose:** Enforces contractual response and resolution time targets for incidents.
- **Key Mechanisms:**
  - Stores organization-defined `sla_policies` mapping each severity to `response_time_minutes` (e.g., `SEV-1` = 15 min) and `resolution_time_minutes` (e.g., `SEV-1` = 240 min).
  - Automatically computes `response_due_at` and `resolution_due_at` in UTC when an incident is opened.
  - **First Response Recording:** Moving an incident to an acknowledged/in-progress state stamps `first_responded_at` and evaluates whether response SLA was met.
  - **Background Breach Evaluator:** An EventBridge scheduled rule triggers an AWS Lambda (or worker) every 2 minutes to scan open `sla_records` where `due_at < NOW()` and `breached = false`, updating flags atomically and publishing breach events to SQS.

### 11.9 Real-Time Notifications Module (`notifications`)
- **Purpose:** Keeps users informed of assignments, approvals, comments, and SLA alerts in real time and asynchronously.
- **Key Mechanisms:**
  - Persists every notification in the `notifications` table (`is_read`, `read_at`) for the in-app notification bell/drawer.
  - Maintains active WebSocket connections (`/ws/notifications`) authenticated via short-lived token/JWT, pushing live JSON payloads to online users.
  - Pushes email/escalation notification jobs onto **Amazon SQS** for durable asynchronous delivery by **AWS Lambda**, keeping FastAPI response paths fast.

### 11.10 File Management Module (`files`)
- **Purpose:** Enables secure attachment of logs, screenshots, runbooks, and evidence to tasks, incidents, projects, and comments.
- **Key Mechanisms:**
  - Enforces strict MIME-type allowlists and maximum file size policies (e.g., 25 MB) prior to issuing a short-lived **Amazon S3 pre-signed PUT URL**.
  - S3 keys follow strict tenant prefixing: `orgs/{organization_id}/{entity_type}/{entity_id}/{uuid}_{sanitized_filename}`.
  - Frontend uploads directly to S3 and calls `/files/{id}/confirm` to verify object existence (`HeadObject`) and transition `upload_status` from `pending` to `verified`.

### 11.11 Analytics and Reporting Module (`analytics`)
- **Purpose:** Aggregates operational metrics for management visibility and SLA auditing.
- **Key Mechanisms:**
  - Computes real-time KPIs via indexed MySQL aggregation queries: Incident counts by severity/status, SLA Response & Resolution Compliance Rate (%), Mean Time to Acknowledge (MTTA), Mean Time to Resolve (MTTR), and Task Throughput per project/team.
  - Supports exporting filtered incident/SLA/task reports to CSV (with large exports offloaded via SQS to S3 and delivered via pre-signed download link).

### 11.12 Audit Logging Module (`audit`)
- **Purpose:** Provides a tamper-evident chronological record of administrative, security, and workflow governance actions.
- **Key Mechanisms:**
  - Exposes an internal `AuditService.record(...)` helper called by domain services within the same transaction or asynchronously via SQS for non-critical read/export logs.
  - Captures `actor_user_id`, `organization_id`, `action`, `resource_type`, `resource_id`, `metadata_json` (before/after diffs), `ip_address`, `user_agent`, and `created_at`.
  - No `UPDATE` or `DELETE` API endpoints exist for `audit_logs`, enforcing application-level immutability.

---

## 12. Use-Case Diagrams and Descriptions

### 12.1 Overall System Use-Case Diagram

```mermaid
flowchart LR
    OrgAdmin["Organization Admin"]
    PM["Project Manager"]
    Member["Engineer / Member"]
    Responder["Incident Responder"]
    Viewer["Viewer"]
    SLAWorker["SLA & Async Worker (Lambda / SQS)"]

    subgraph CloudFlow["CloudFlow Platform Boundary"]
        UC1(["Register & Authenticate (JWT)"])
        UC2(["Manage Organization & RBAC Roles"])
        UC3(["Manage Teams & Members"])
        UC4(["Create & Manage Projects"])
        UC5(["Create & Transition Tasks"])
        UC6(["Configure Dynamic Workflows"])
        UC7(["Approve / Reject Gated Transitions"])
        UC8(["Report & Triage Incidents"])
        UC9(["Configure SLA Policies"])
        UC10(["Evaluate SLA Breaches & Escalate"])
        UC11(["Upload & Download Attachments (S3)"])
        UC12(["Receive Real-Time Notifications (WS)"])
        UC13(["View Analytics & Export Reports"])
        UC14(["Inspect Audit Logs"])
    end

    OrgAdmin --- UC1
    OrgAdmin --- UC2
    OrgAdmin --- UC3
    OrgAdmin --- UC6
    OrgAdmin --- UC9
    OrgAdmin --- UC14

    PM --- UC1
    PM --- UC3
    PM --- UC4
    PM --- UC6
    PM --- UC7
    PM --- UC13

    Member --- UC1
    Member --- UC5
    Member --- UC8
    Member --- UC11
    Member --- UC12

    Responder --- UC1
    Responder --- UC7
    Responder --- UC8
    Responder --- UC11
    Responder --- UC12
    Responder --- UC13

    Viewer --- UC1
    Viewer --- UC13

    SLAWorker --- UC10
    SLAWorker --- UC12
```

### 12.2 Key Use-Case Descriptions

#### UC-01: Create Organization & Onboard Tenant Admin
- **Primary Actor:** New Organization Admin
- **Preconditions:** User has a verified email/account or registers concurrently.
- **Main Flow:**
  1. User submits organization name and slug (`POST /api/v1/organizations`).
  2. System validates slug uniqueness and creates the `organizations` record.
  3. System seeds default RBAC roles (`Org Admin`, `Project Manager`, `Team Lead`, `Member`, `Incident Responder`, `Viewer`), default Task and Incident workflows, and default `SEV-1` to `SEV-4` SLA policies.
  4. System adds the creator to `organization_members` with the `Org Admin` role and emits an `org.created` audit log.
  5. System issues updated JWT tokens scoped to the new `organization_id`.
- **Postconditions:** Tenant workspace is isolated and immediately operational.

#### UC-02: Execute Workflow Transition with Approval Gate
- **Primary Actors:** Engineer / Member (Requester), Project Manager / Team Lead (Approver)
- **Preconditions:** A task or incident exists in state $S_1$, and transition $S_1 \to S_2$ exists with `requires_approval = true`.
- **Main Flow:**
  1. Requester invokes transition endpoint (`POST /api/v1/tasks/{id}/transition` with `to_state_id = S_2`).
  2. Workflow Engine verifies the transition edge exists and checks `allowed_role_id`.
  3. Because `requires_approval = true`, system creates a `pending` record in `approval_requests` rather than mutating `current_state_id`.
  4. System persists an in-app notification for eligible approvers, pushes via WebSocket, and enqueues an SQS email alert.
  5. Approver reviews and submits `POST /api/v1/approvals/{approval_id}/decision` with `decision = approved`.
  6. System marks the approval as `approved`, atomically updates the entity's `current_state_id` to $S_2$, writes an audit log, and notifies the requester.
- **Alternative Flow:** If approver selects `rejected`, the entity remains in $S_1$, `decision_comment` is saved, and the requester is notified.

#### UC-03: Report Incident, Bind SLA Policy, and Detect Breach
- **Primary Actors:** Engineer / Member (Reporter), Incident Responder, SLA & Notification Worker
- **Preconditions:** Organization has active SLA policies and a default Incident workflow.
- **Main Flow:**
  1. Reporter submits incident title, description, severity (`SEV-1`), and optional `project_id`.
  2. Incident Service assigns sequential `incident_number`, binds the initial workflow state, and looks up the matching `sla_policies` row for `SEV-1`.
  3. System inserts an `sla_records` row with `response_due_at = created_at + response_time_minutes` and `resolution_due_at = created_at + resolution_time_minutes`.
  4. System notifies on-call Incident Responders via WebSocket and SQS.
  5. *Scenario A (Timely Response):* Responder acknowledges the incident before `response_due_at`; `first_responded_at` is stamped and `response_breached` remains `false`.
  6. *Scenario B (Breach):* If `NOW() > response_due_at` and `first_responded_at IS NULL`, the scheduled EventBridge Lambda worker sets `response_breached = true`, increments `escalation_level`, and sends an SQS escalation message to notify managers and responders.

#### UC-04: Secure File Upload via Amazon S3 Pre-Signed URL
- **Primary Actor:** Authenticated Member / Responder
- **Preconditions:** User has permission to view/edit the target `task` or `incident` in their organization.
- **Main Flow:**
  1. Client requests an upload slot (`POST /api/v1/files/presign`) with filename, `content_type`, `file_size_bytes`, `entity_type`, and `entity_id`.
  2. Backend validates tenant ownership of the target entity, MIME type allowlist, and size limit ($\le 25\text{ MB}$).
  3. Backend creates a `file_attachments` row with `upload_status = pending` and generates a 5-minute S3 pre-signed PUT URL scoped to `orgs/{org_id}/{entity_type}/{entity_id}/{uuid}_{filename}`.
  4. Client uploads file bytes directly to Amazon S3 via HTTPS PUT.
  5. Client calls `POST /api/v1/files/{file_id}/confirm`.
  6. Backend verifies object existence on S3 via `HeadObject`, updates `upload_status = verified`, and logs an audit entry.

---

## 13. System Architecture Design

### 13.1 Architectural Style: Modular Monolithic FastAPI

CloudFlow adopts a **Modular Monolithic Architecture** for its backend API service. All 12 business modules run inside a single FastAPI application process and deploy as one container image, while enforcing strict internal boundaries:

- **Module Isolation:** Each module (`app/modules/<domain>/`) owns its own `router.py` (HTTP/WS transport), `schemas.py` (Pydantic v2 DTOs), `service.py` (business rules), `repository.py` (SQLAlchemy 2.0 queries), and `models.py` (ORM entities).
- **No Cross-Module Repository Access:** Module A never imports Module B's `repository.py` directly; it interacts only through Module B's public `service.py` interface or internal domain events.
- **Shared Kernel (`app/core/`):** Contains database session management, JWT security dependencies, tenant context extraction, configuration settings, exception handlers, SQS publisher, and S3 client wrapper.

### 13.2 High-Level Logical System Architecture Diagram

```mermaid
flowchart TB
    Client["React.js + TypeScript + Tailwind CSS SPA"]
    ALB["Application Load Balancer (HTTPS / WSS)"]

    subgraph ECS["Amazon ECS Fargate - Backend Service"]
        subgraph FastAPI["FastAPI Modular Monolith Container"]
            MW["Auth, Tenant Context & Rate-Limit Middleware"]
            M1["Auth & RBAC"]
            M2["Org, Users & Teams"]
            M3["Projects & Tasks"]
            M4["Dynamic Workflows & Approvals"]
            M5["Incidents & SLA"]
            M6["Files, Analytics & Audit"]
            WS["WebSocket Connection Manager"]
            Core["Core Kernel (SQLAlchemy 2.0, S3 SDK, SQS Publisher)"]
        end
    end

    RDS[("Amazon RDS MySQL 8.0")]
    S3[("Amazon S3 Bucket")]
    SQS["Amazon SQS + DLQ"]
    EB["Amazon EventBridge (2-min Schedule)"]
    Lambda["AWS Lambda Workers (SLA Evaluator & Notifier)"]
    CW["Amazon CloudWatch (Logs & Alarms)"]

    Client -->|"REST /api/v1/* & WS /ws/*"| ALB
    Client -->|"Direct Pre-Signed PUT / GET"| S3
    ALB --> MW
    ALB --> WS
    MW --> M1 & M2 & M3 & M4 & M5 & M6
    M1 & M2 & M3 & M4 & M5 & M6 --> Core
    Core -->|"Async / Pooled Queries"| RDS
    Core -->|"Generate Pre-Signed URLs"| S3
    Core -->|"Publish Async Events"| SQS
    EB -->|"Scheduled Trigger"| Lambda
    SQS -->|"Event Source Mapping"| Lambda
    Lambda -->|"Read/Update SLA & Notify"| RDS
    FastAPI -->|"Structured Logs"| CW
    Lambda -->|"Execution Logs"| CW
```

### 13.3 Sequence Diagram: Incident Creation, SLA Binding & Real-Time Notification

```mermaid
sequenceDiagram
    actor User as Reporter (React SPA)
    participant API as FastAPI Incident Router
    participant Auth as Auth & Tenant Middleware
    participant IncSvc as Incident & SLA Service
    participant DB as RDS MySQL
    participant WS as WebSocket Manager
    participant SQS as Amazon SQS

    User->>API: POST /api/v1/incidents (JWT + Payload)
    API->>Auth: Verify JWT & Check incident:create
    Auth-->>API: Context (user_id, org_id, role_id)
    API->>IncSvc: create_incident(org_id, payload)
    IncSvc->>DB: BEGIN TX - Insert incident & initial state
    IncSvc->>DB: Query sla_policies for org_id + severity
    IncSvc->>DB: Insert sla_records (response_due_at, resolution_due_at)
    IncSvc->>DB: Insert notifications & audit_logs
    IncSvc->>DB: COMMIT TX
    IncSvc-->>WS: Push live notification to online org responders
    WS-->>User: WebSocket event (incident.created)
    IncSvc->>SQS: Enqueue email/escalation notification job
    IncSvc-->>API: Return IncidentResponse (201 Created)
    API-->>User: HTTP 201 JSON
```

### 13.4 Architectural Decisions & Rationale

| Decision | Choice Made | Why This Decision Was Made |
| :--- | :--- | :--- |
| **Backend Pattern** | Modular Monolith (FastAPI) | Microservices from day one add distributed transaction overhead, network latency, and DevOps complexity that derail academic/MVP timelines. A modular monolith achieves fast iteration, ACID database transactions across tasks/workflows/incidents, and zero-cost local debugging while maintaining clean module boundaries for future extraction. |
| **Multi-Tenancy Model** | Shared Database, Shared Schema (`organization_id`) | Separate databases per tenant explode RDS connection/provisioning costs; separate schemas complicate Alembic migrations. A shared schema with composite `(organization_id, ...)` indexes gives strong logical isolation, simple schema migrations, and cost-efficient RDS pooling. |
| **Primary Database** | MySQL 8.0 on Amazon RDS | Workflows, RBAC permissions, relational foreign keys, approval states, and ACID SLA updates are inherently relational. MySQL 8.0 provides InnoDB row-level locking, CTEs, JSON columns for audit diffs, and seamless SQLAlchemy 2.0 support. |
| **File Storage** | Amazon S3 via Pre-Signed URLs | Streaming 25 MB files through FastAPI containers wastes ECS Fargate memory/CPU and blocks worker capacity. Pre-signed URLs offload binary transfer directly between browser and S3 while keeping authorization in FastAPI. |
| **Async & Scheduled Work** | SQS + EventBridge + AWS Lambda | Keeping email rendering, CSV export generation, and periodic SLA scanning out of the HTTP request path guarantees consistent low API latency and prevents duplicate execution when multiple ECS tasks run concurrently. |
| **Container Runtime** | ECS Fargate + ALB | Eliminates EC2 OS patching and cluster node management compared to self-managed Kubernetes/EKS while providing native IAM task roles, ALB integration, and automated horizontal scaling. |

### 13.5 Future Service Separation Strategy

Because each domain module in FastAPI communicates exclusively through service interfaces and emits domain events, CloudFlow can evolve into microservices incrementally without a rewrite:

1. **Phase A (Current):** All 12 modules share one RDS MySQL instance and one FastAPI ECS Service; async events flow through SQS.
2. **Phase B (Extract Notification & SLA Engine):** Move `notifications` and `sla` evaluation consumers into an independent ECS service or Lambda-only microservice reading from SQS/EventBridge, updating `sla_records` via internal API or dedicated schema.
3. **Phase C (Extract Analytics Read Replica):** Point the `analytics` module to an Amazon RDS Read Replica so heavy reporting queries never contend with transactional incident/task writes.

### 13.6 Potential Technical Challenges & Mitigations

| Technical Challenge | Root Cause | Architectural Mitigation |
| :--- | :--- | :--- |
| **1. WebSocket Fan-Out Across Scaled ECS Tasks** | When ECS Auto Scaling launches 2+ Fargate tasks behind ALB, an in-memory WebSocket dictionary on Task A cannot push messages generated by an HTTP request handled on Task B. | **Phase 2 Mitigation:** Enable ALB sticky sessions for WebSocket connections and route cross-task notifications cleanly. For horizontal WebSocket fan-out at scale, introduce either a lightweight Redis Pub/Sub backplane (ElastiCache) or have Lambda/SQS broadcast to an internal notification endpoint / AWS API Gateway WebSockets in future iterations. Explicitly document single-node vs multi-task WS behavior in testing. |
| **2. Accidental Cross-Tenant Data Leakage** | A developer forgets `.where(Model.organization_id == org_id)` in a SQLAlchemy query. | Implement a `TenantScopedRepository` base class that requires `org_id` in every query method and enforce automated cross-tenant negative security tests in `pytest` CI. |
| **3. Concurrent Workflow Transitions / Double Approvals** | Two users click transition or approve on the same task/incident simultaneously, causing race conditions. | Use optimistic locking (`version` column) or MySQL `SELECT ... FOR UPDATE` inside the transition service transaction so only one transition succeeds cleanly (`409 Conflict` for the stale request). |
| **4. SLA Clock Accuracy & Duplicate Breach Alerts** | Multiple workers or overlapping EventBridge triggers could send duplicate SLA breach alerts. | Make Lambda SLA evaluation idempotent using atomic conditional updates (`UPDATE sla_records SET response_breached = 1 WHERE id = :id AND response_breached = 0`) before enqueueing SQS alerts. |
| **5. Orphaned `pending` S3 File Records** | User requests a pre-signed PUT URL, creates a `pending` DB record, and closes the browser without uploading. | Run a scheduled S3 lifecycle rule / cleanup job to purge unconfirmed `pending` records older than 24 hours. |

---

## 14. Database Entity Identification and Relationships

### 14.1 Core Entities

CloudFlow models **22 normalized relational entities** grouped into five functional clusters:

1. **Identity, Tenancy & RBAC:** `organizations`, `users`, `roles`, `permissions`, `role_permissions`, `organization_members`, `refresh_tokens`, `teams`, `team_members`.
2. **Projects & Tasks:** `projects`, `tasks`, `comments`.
3. **Dynamic Workflows & Approvals:** `workflows`, `workflow_states`, `workflow_transitions`, `approval_requests`.
4. **Incidents & SLA Tracking:** `incidents`, `sla_policies`, `sla_records`.
5. **Platform Services:** `file_attachments`, `notifications`, `audit_logs`.

### 14.2 Entity-Relationship Diagram (ER Diagram)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : "has"
    USERS ||--o{ ORGANIZATION_MEMBERS : "belongs to"
    ROLES ||--o{ ORGANIZATION_MEMBERS : "assigned via"
    ORGANIZATIONS ||--o{ ROLES : "defines"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "mapped in"
    USERS ||--o{ REFRESH_TOKENS : "owns"
    ORGANIZATIONS ||--o{ REFRESH_TOKENS : "scopes"

    ORGANIZATIONS ||--o{ TEAMS : "contains"
    TEAMS ||--o{ TEAM_MEMBERS : "has"
    USERS ||--o{ TEAM_MEMBERS : "joins"

    ORGANIZATIONS ||--o{ PROJECTS : "owns"
    TEAMS ||--o{ PROJECTS : "manages"
    PROJECTS ||--o{ TASKS : "contains"
    TASKS ||--o{ TASKS : "subtasks"

    ORGANIZATIONS ||--o{ WORKFLOWS : "configures"
    WORKFLOWS ||--o{ WORKFLOW_STATES : "contains"
    WORKFLOWS ||--o{ WORKFLOW_TRANSITIONS : "defines"
    WORKFLOW_STATES ||--o{ WORKFLOW_TRANSITIONS : "from and to"
    WORKFLOWS ||--o{ TASKS : "governs"
    WORKFLOWS ||--o{ INCIDENTS : "governs"
    WORKFLOW_TRANSITIONS ||--o{ APPROVAL_REQUESTS : "triggers"

    ORGANIZATIONS ||--o{ SLA_POLICIES : "defines"
    ORGANIZATIONS ||--o{ INCIDENTS : "tracks"
    PROJECTS ||--o{ INCIDENTS : "impacts"
    SLA_POLICIES ||--o{ INCIDENTS : "applies to"
    INCIDENTS ||--|| SLA_RECORDS : "monitored by"
    SLA_POLICIES ||--o{ SLA_RECORDS : "measures"

    ORGANIZATIONS ||--o{ COMMENTS : "scopes"
    ORGANIZATIONS ||--o{ FILE_ATTACHMENTS : "isolates"
    ORGANIZATIONS ||--o{ NOTIFICATIONS : "scopes"
    USERS ||--o{ NOTIFICATIONS : "receives"
    ORGANIZATIONS ||--o{ AUDIT_LOGS : "records"

    ORGANIZATIONS {
        bigint id PK
        varchar name
        varchar slug
        varchar status
        varchar plan_tier
    }
    USERS {
        bigint id PK
        varchar email
        varchar password_hash
        varchar full_name
        boolean is_active
    }
    ROLES {
        bigint id PK
        bigint organization_id FK
        varchar name
        boolean is_system_role
    }
    PERMISSIONS {
        bigint id PK
        varchar code
        varchar resource
        varchar action
    }
    ROLE_PERMISSIONS {
        bigint role_id PK
        bigint permission_id PK
    }
    ORGANIZATION_MEMBERS {
        bigint id PK
        bigint organization_id FK
        bigint user_id FK
        bigint role_id FK
        varchar status
    }
    REFRESH_TOKENS {
        bigint id PK
        bigint user_id FK
        bigint organization_id FK
        varchar token_hash
        datetime expires_at
    }
    TEAMS {
        bigint id PK
        bigint organization_id FK
        varchar name
        bigint lead_user_id FK
    }
    TEAM_MEMBERS {
        bigint team_id PK
        bigint user_id PK
        bigint organization_id FK
    }
    PROJECTS {
        bigint id PK
        bigint organization_id FK
        bigint team_id FK
        varchar key_prefix
        varchar name
        varchar status
    }
    WORKFLOWS {
        bigint id PK
        bigint organization_id FK
        varchar name
        varchar entity_type
        boolean is_default
    }
    WORKFLOW_STATES {
        bigint id PK
        bigint organization_id FK
        bigint workflow_id FK
        varchar name
        varchar category
        boolean is_initial
        boolean is_terminal
    }
    WORKFLOW_TRANSITIONS {
        bigint id PK
        bigint organization_id FK
        bigint workflow_id FK
        bigint from_state_id FK
        bigint to_state_id FK
        boolean requires_approval
        bigint allowed_role_id FK
    }
    TASKS {
        bigint id PK
        bigint organization_id FK
        bigint project_id FK
        bigint workflow_id FK
        bigint current_state_id FK
        bigint parent_task_id FK
        int task_number
        varchar title
        varchar priority
    }
    APPROVAL_REQUESTS {
        bigint id PK
        bigint organization_id FK
        varchar entity_type
        bigint entity_id
        bigint transition_id FK
        bigint requested_by FK
        bigint approver_id FK
        varchar status
    }
    SLA_POLICIES {
        bigint id PK
        bigint organization_id FK
        varchar severity
        int response_time_minutes
        int resolution_time_minutes
    }
    INCIDENTS {
        bigint id PK
        bigint organization_id FK
        bigint project_id FK
        bigint workflow_id FK
        bigint current_state_id FK
        bigint sla_policy_id FK
        int incident_number
        varchar severity
        varchar title
    }
    SLA_RECORDS {
        bigint id PK
        bigint organization_id FK
        bigint incident_id FK
        bigint sla_policy_id FK
        datetime response_due_at
        datetime resolution_due_at
        boolean response_breached
        boolean resolution_breached
    }
    COMMENTS {
        bigint id PK
        bigint organization_id FK
        varchar entity_type
        bigint entity_id
        bigint author_id FK
        text body
    }
    FILE_ATTACHMENTS {
        bigint id PK
        bigint organization_id FK
        varchar entity_type
        bigint entity_id
        bigint uploaded_by FK
        varchar s3_key
        varchar upload_status
    }
    NOTIFICATIONS {
        bigint id PK
        bigint organization_id FK
        bigint user_id FK
        varchar event_type
        boolean is_read
    }
    AUDIT_LOGS {
        bigint id PK
        bigint organization_id FK
        bigint actor_user_id FK
        varchar action
        varchar resource_type
        bigint resource_id
    }
```

### 14.3 Database Relationship Explanations

- **Multi-Tenant Membership (`users` $\leftrightarrow$ `organizations`):** A single user can participate in multiple organizations with different roles in each (`organization_members` acts as the junction table carrying `role_id` and `status`).
- **RBAC Normalization (`roles` $\leftrightarrow$ `permissions`):** `role_permissions` resolves the many-to-many mapping between organization-scoped roles and global permission codes (`task:create`, `incident:manage`, etc.).
- **Hierarchical Tasks (`tasks` $\to$ `tasks`):** A self-referencing foreign key (`parent_task_id`) allows tasks to decompose into subtasks without creating a separate subtasks table.
- **State Machine Modeling (`workflows` $\to$ `workflow_states` & `workflow_transitions`):** Each workflow owns ordered states and directed transition pairs (`from_state_id`, `to_state_id`). Both `tasks` and `incidents` reference `workflow_id` and `current_state_id`, ensuring uniform workflow governance across modules.
- **Polymorphic Collaboration Links (`approval_requests`, `comments`, `file_attachments`):** Instead of creating duplicate comment/file/approval tables for tasks and incidents, these tables use `(organization_id, entity_type, entity_id)` indexed pairs. Referential integrity for `organization_id` is strictly enforced via foreign key to `organizations`, and entity existence is validated in the service layer.
- **1-to-1 Incident SLA Tracking (`incidents` $\leftrightarrow$ `sla_records`):** Each incident has a unique `sla_records` row (`UNIQUE(incident_id)`) tracking exact UTC deadlines and breach flags independently of incident descriptions, enabling fast scheduled scans by the SLA worker.

---

## 15. Initial Database Schema

All tables use **MySQL 8.0** (`ENGINE=InnoDB`, `DEFAULT CHARSET=utf8mb4`, `COLLATE=utf8mb4_unicode_ci`) and store timestamps in **UTC**.

### 15.1 Identity, Multi-Tenancy, RBAC & Teams

#### `organizations`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `name` | `VARCHAR(150)` | `NOT NULL` | Display name of organization |
| `slug` | `VARCHAR(100)` | `NOT NULL, UNIQUE` | URL-safe unique tenant identifier |
| `status` | `ENUM('active','suspended')` | `NOT NULL DEFAULT 'active'` | Tenant operational state |
| `plan_tier` | `VARCHAR(50)` | `NOT NULL DEFAULT 'standard'` | Workspace tier metadata |
| `settings_json` | `JSON` | `NULL` | Tenant preferences (timezone, escalation flags) |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Last update timestamp |

#### `users`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Surrogate primary key |
| `email` | `VARCHAR(255)` | `NOT NULL, UNIQUE` | Login email (normalized lowercase) |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Argon2id password hash |
| `full_name` | `VARCHAR(150)` | `NOT NULL` | User display name |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Account active flag |
| `last_login_at` | `DATETIME(6)` | `NULL` | Last successful login timestamp |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Update timestamp |

#### `roles`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Role identifier |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant owner |
| `name` | `VARCHAR(80)` | `NOT NULL` | Role name (e.g., `Org Admin`) |
| `description` | `VARCHAR(255)` | `NULL` | Role summary |
| `is_system_role` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Protects seeded roles from deletion |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| *Index* | | `UNIQUE(organization_id, name)` | Unique role name per tenant |

#### `permissions`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Permission identifier |
| `code` | `VARCHAR(100)` | `NOT NULL, UNIQUE` | Canonical code (e.g., `incident:manage`) |
| `resource` | `VARCHAR(50)` | `NOT NULL` | Resource group |
| `action` | `VARCHAR(50)` | `NOT NULL` | Action verb |
| `description` | `VARCHAR(255)` | `NULL` | Human-readable explanation |

#### `role_permissions`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `role_id` | `BIGINT UNSIGNED` | `PK, FK -> roles.id ON DELETE CASCADE` | Role reference |
| `permission_id` | `BIGINT UNSIGNED` | `PK, FK -> permissions.id ON DELETE CASCADE` | Permission reference |

#### `organization_members`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Membership ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant reference |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | User reference |
| `role_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> roles.id` | Assigned RBAC role |
| `status` | `ENUM('invited','active','suspended')` | `NOT NULL DEFAULT 'active'` | Membership state |
| `joined_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Join timestamp |
| *Index* | | `UNIQUE(organization_id, user_id)` | Prevents duplicate membership |

#### `refresh_tokens`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Token record ID |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id ON DELETE CASCADE` | Owner user |
| `organization_id` | `BIGINT UNSIGNED` | `NULL, FK -> organizations.id` | Active tenant context |
| `token_hash` | `CHAR(64)` | `NOT NULL, UNIQUE` | SHA-256 hash of opaque refresh token |
| `expires_at` | `DATETIME(6)` | `NOT NULL` | Expiration timestamp |
| `revoked_at` | `DATETIME(6)` | `NULL` | Revocation timestamp |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Issued timestamp |

#### `teams` & `team_members`
- **`teams`:** `id` (PK), `organization_id` (FK -> `organizations.id`), `name` (`VARCHAR(120)`), `description` (`TEXT`), `lead_user_id` (FK -> `users.id`, NULL), `created_at`, `updated_at`. Unique index `(organization_id, name)`.
- **`team_members`:** `team_id` (PK, FK -> `teams.id`), `user_id` (PK, FK -> `users.id`), `organization_id` (FK -> `organizations.id`), `joined_at` (`DATETIME(6)`).

---

### 15.2 Projects, Workflows, Tasks & Approvals

#### `projects`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Project ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `team_id` | `BIGINT UNSIGNED` | `NULL, FK -> teams.id` | Owning team |
| `key_prefix` | `VARCHAR(16)` | `NOT NULL` | Short code (e.g., `CF`) |
| `name` | `VARCHAR(150)` | `NOT NULL` | Project name |
| `description` | `TEXT` | `NULL` | Project scope/summary |
| `status` | `ENUM('planned','active','on_hold','completed','archived')` | `NOT NULL DEFAULT 'active'` | Lifecycle status |
| `owner_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | Project manager/owner |
| `start_date` | `DATE` | `NULL` | Planned start date |
| `target_date` | `DATE` | `NULL` | Target completion date |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Update timestamp |
| *Index* | | `UNIQUE(organization_id, key_prefix)` | Unique project key per org |

#### `workflows`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Workflow ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `name` | `VARCHAR(120)` | `NOT NULL` | Workflow name |
| `description` | `VARCHAR(255)` | `NULL` | Description |
| `entity_type` | `ENUM('task','incident')` | `NOT NULL` | Applicable domain entity |
| `is_default` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Default workflow for entity type |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Active flag |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Update timestamp |

#### `workflow_states`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | State ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `workflow_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflows.id ON DELETE CASCADE` | Parent workflow |
| `name` | `VARCHAR(80)` | `NOT NULL` | Display label (e.g., `In Triage`) |
| `state_key` | `VARCHAR(80)` | `NOT NULL` | Machine key (e.g., `in_triage`) |
| `category` | `ENUM('todo','in_progress','review','done','cancelled')` | `NOT NULL` | Semantic reporting bucket |
| `display_order` | `INT` | `NOT NULL DEFAULT 0` | Kanban column order |
| `is_initial` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Starting state flag |
| `is_terminal` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Closing state flag |
| `color_hex` | `CHAR(7)` | `NOT NULL DEFAULT '#64748B'` | UI badge color |
| *Index* | | `UNIQUE(workflow_id, state_key)` | Unique state key per workflow |

#### `workflow_transitions`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Transition ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `workflow_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflows.id ON DELETE CASCADE` | Parent workflow |
| `from_state_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflow_states.id` | Source state |
| `to_state_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflow_states.id` | Target state |
| `name` | `VARCHAR(100)` | `NOT NULL` | Action label (e.g., `Submit for Approval`) |
| `requires_approval` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Triggers approval gate if true |
| `allowed_role_id` | `BIGINT UNSIGNED` | `NULL, FK -> roles.id` | Optional role restriction |
| *Index* | | `UNIQUE(workflow_id, from_state_id, to_state_id)` | Prevents duplicate transition edges |

#### `tasks`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Task ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `project_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> projects.id` | Parent project |
| `workflow_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflows.id` | Governing workflow |
| `current_state_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflow_states.id` | Active workflow state |
| `parent_task_id` | `BIGINT UNSIGNED` | `NULL, FK -> tasks.id` | Optional parent task for subtasks |
| `task_number` | `INT UNSIGNED` | `NOT NULL` | Sequential project task number |
| `title` | `VARCHAR(255)` | `NOT NULL` | Task summary |
| `description` | `TEXT` | `NULL` | Detailed description |
| `priority` | `ENUM('low','medium','high','critical')` | `NOT NULL DEFAULT 'medium'` | Task priority |
| `assignee_id` | `BIGINT UNSIGNED` | `NULL, FK -> users.id` | Assigned owner |
| `reporter_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | Creator |
| `due_date` | `DATETIME(6)` | `NULL` | Target due timestamp |
| `version` | `INT UNSIGNED` | `NOT NULL DEFAULT 1` | Optimistic lock counter |
| `completed_at` | `DATETIME(6)` | `NULL` | Terminal completion timestamp |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Update timestamp |
| *Indexes* | | `UNIQUE(project_id, task_number)`, `INDEX(organization_id, project_id, current_state_id)` | Fast tenant & board filtering |

#### `approval_requests`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Approval ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `entity_type` | `ENUM('task','incident')` | `NOT NULL` | Target item type |
| `entity_id` | `BIGINT UNSIGNED` | `NOT NULL` | Target task/incident ID |
| `transition_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflow_transitions.id` | Requested transition |
| `requested_by` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | Requesting user |
| `approver_id` | `BIGINT UNSIGNED` | `NULL, FK -> users.id` | User who decided |
| `status` | `ENUM('pending','approved','rejected')` | `NOT NULL DEFAULT 'pending'` | Decision state |
| `decision_comment` | `TEXT` | `NULL` | Approver rationale |
| `decided_at` | `DATETIME(6)` | `NULL` | Decision timestamp |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| *Index* | | `INDEX(organization_id, status, entity_type, entity_id)` | Fast pending approval lookup |

---

### 15.3 Incidents, SLA Tracking & Platform Services

#### `sla_policies`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Policy ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `name` | `VARCHAR(120)` | `NOT NULL` | Policy label |
| `severity` | `ENUM('sev1','sev2','sev3','sev4')` | `NOT NULL` | Target severity |
| `response_time_minutes` | `INT UNSIGNED` | `NOT NULL` | Max time to first response |
| `resolution_time_minutes` | `INT UNSIGNED` | `NOT NULL` | Max time to resolution |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Active policy indicator |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Update timestamp |
| *Index* | | `UNIQUE(organization_id, severity, is_active)` | One active policy per severity/org (enforced via partial/service rule) |

#### `incidents`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Incident ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `project_id` | `BIGINT UNSIGNED` | `NULL, FK -> projects.id` | Optional impacted project |
| `workflow_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflows.id` | Governing incident workflow |
| `current_state_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> workflow_states.id` | Current state |
| `sla_policy_id` | `BIGINT UNSIGNED` | `NULL, FK -> sla_policies.id` | Bound SLA policy |
| `incident_number` | `INT UNSIGNED` | `NOT NULL` | Sequential org incident number |
| `title` | `VARCHAR(255)` | `NOT NULL` | Incident headline |
| `description` | `TEXT` | `NOT NULL` | Detailed symptoms/impact |
| `severity` | `ENUM('sev1','sev2','sev3','sev4')` | `NOT NULL` | Severity level |
| `reporter_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | User who reported incident |
| `assignee_id` | `BIGINT UNSIGNED` | `NULL, FK -> users.id` | Assigned responder |
| `acknowledged_at` | `DATETIME(6)` | `NULL` | Acknowledgment timestamp |
| `resolved_at` | `DATETIME(6)` | `NULL` | Resolution timestamp |
| `closed_at` | `DATETIME(6)` | `NULL` | Closure timestamp |
| `root_cause_summary` | `TEXT` | `NULL` | Post-incident RCA summary |
| `version` | `INT UNSIGNED` | `NOT NULL DEFAULT 1` | Optimistic lock counter |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Update timestamp |
| *Indexes* | | `UNIQUE(organization_id, incident_number)`, `INDEX(organization_id, severity, current_state_id)` | Fast triage & dashboard queries |

#### `sla_records`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | SLA record ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `incident_id` | `BIGINT UNSIGNED` | `NOT NULL, UNIQUE, FK -> incidents.id ON DELETE CASCADE` | 1-to-1 incident link |
| `sla_policy_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> sla_policies.id` | Snapshot policy reference |
| `response_due_at` | `DATETIME(6)` | `NOT NULL` | Computed response deadline |
| `resolution_due_at` | `DATETIME(6)` | `NOT NULL` | Computed resolution deadline |
| `first_responded_at` | `DATETIME(6)` | `NULL` | Actual response time |
| `resolved_at` | `DATETIME(6)` | `NULL` | Actual resolution time |
| `response_breached` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Response breach flag |
| `resolution_breached` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Resolution breach flag |
| `escalation_level` | `TINYINT UNSIGNED` | `NOT NULL DEFAULT 0` | Escalation counter |
| `last_evaluated_at` | `DATETIME(6)` | `NULL` | Last worker evaluation time |
| *Index* | | `INDEX(response_breached, response_due_at)`, `INDEX(resolution_breached, resolution_due_at)` | Optimizes EventBridge Lambda breach scans |

#### `comments`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Comment ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `entity_type` | `ENUM('task','incident')` | `NOT NULL` | Target entity type |
| `entity_id` | `BIGINT UNSIGNED` | `NOT NULL` | Target entity ID |
| `author_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | Author user |
| `body` | `TEXT` | `NOT NULL` | Markdown comment content |
| `is_internal` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Internal note flag |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| `updated_at` | `DATETIME(6)` | `NOT NULL ON UPDATE CURRENT_TIMESTAMP(6)` | Update timestamp |
| *Index* | | `INDEX(organization_id, entity_type, entity_id, created_at)` | Chronological thread fetch |

#### `file_attachments`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Attachment ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `entity_type` | `ENUM('task','incident','project','comment')` | `NOT NULL` | Attached parent type |
| `entity_id` | `BIGINT UNSIGNED` | `NOT NULL` | Attached parent ID |
| `uploaded_by` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | Uploader user |
| `original_filename` | `VARCHAR(255)` | `NOT NULL` | User-visible file name |
| `content_type` | `VARCHAR(120)` | `NOT NULL` | Validated MIME type |
| `file_size_bytes` | `BIGINT UNSIGNED` | `NOT NULL` | File size in bytes |
| `s3_bucket` | `VARCHAR(120)` | `NOT NULL` | Target S3 bucket name |
| `s3_key` | `VARCHAR(512)` | `NOT NULL, UNIQUE` | Tenant-prefixed S3 object key |
| `upload_status` | `ENUM('pending','verified','deleted')` | `NOT NULL DEFAULT 'pending'` | Upload verification state |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| *Index* | | `INDEX(organization_id, entity_type, entity_id)` | Fast entity file listing |

#### `notifications`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Notification ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> users.id` | Recipient user |
| `event_type` | `VARCHAR(80)` | `NOT NULL` | e.g., `incident.sla_breached` |
| `title` | `VARCHAR(160)` | `NOT NULL` | Short alert title |
| `message` | `VARCHAR(500)` | `NOT NULL` | Alert summary |
| `entity_type` | `VARCHAR(50)` | `NULL` | Deep-link target type |
| `entity_id` | `BIGINT UNSIGNED` | `NULL` | Deep-link target ID |
| `is_read` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Read status |
| `read_at` | `DATETIME(6)` | `NULL` | Read timestamp |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Creation timestamp |
| *Index* | | `INDEX(organization_id, user_id, is_read, created_at)` | Fast unread inbox queries |

#### `audit_logs`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | Audit entry ID |
| `organization_id` | `BIGINT UNSIGNED` | `NOT NULL, FK -> organizations.id` | Tenant scope |
| `actor_user_id` | `BIGINT UNSIGNED` | `NULL, FK -> users.id` | Acting user (`NULL` for system SLA worker) |
| `action` | `VARCHAR(100)` | `NOT NULL` | Action verb (e.g., `workflow.transition_executed`) |
| `resource_type` | `VARCHAR(60)` | `NOT NULL` | Target resource type |
| `resource_id` | `BIGINT UNSIGNED` | `NULL` | Target resource ID |
| `metadata_json` | `JSON` | `NULL` | Structured diff/context metadata |
| `ip_address` | `VARCHAR(45)` | `NULL` | Client IPv4/IPv6 |
| `user_agent` | `VARCHAR(255)` | `NULL` | Client user agent |
| `created_at` | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` | Immutable event timestamp |
| *Index* | | `INDEX(organization_id, created_at)`, `INDEX(organization_id, resource_type, resource_id)` | Fast compliance filtering |

---

## 16. API Module Planning

All REST endpoints are versioned under `/api/v1`, accept/return `application/json`, enforce Pydantic v2 schema validation, and use standardized pagination (`?page=1&page_size=20`) and RFC 7807-style error responses (`{ "error": { "code": "...", "message": "...", "request_id": "..." } }`).

| Module | Base Prefix | Planned Endpoints |
| :--- | :--- | :--- |
| **Health & Docs** | `/api/v1/health` | `GET /live` (liveness), `GET /ready` (RDS MySQL connectivity check for ALB/ECS) |
| **Auth** | `/api/v1/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `POST /switch-org`, `GET /me` |
| **Organizations** | `/api/v1/organizations` | `POST /`, `GET /current`, `PATCH /current`, `GET /mine` |
| **Users & Roles** | `/api/v1/members` & `/roles` | `GET /members`, `POST /members/invite`, `PATCH /members/{id}/role`, `PATCH /members/{id}/status`, `GET /roles`, `POST /roles`, `PUT /roles/{id}/permissions` |
| **Teams** | `/api/v1/teams` | `GET /`, `POST /`, `GET /{id}`, `PATCH /{id}`, `DELETE /{id}`, `POST /{id}/members`, `DELETE /{id}/members/{user_id}` |
| **Projects** | `/api/v1/projects` | `GET /`, `POST /`, `GET /{id}`, `PATCH /{id}`, `DELETE /{id}` (soft/archive) |
| **Workflows** | `/api/v1/workflows` | `GET /`, `POST /`, `GET /{id}`, `PATCH /{id}`, `POST /{id}/states`, `POST /{id}/transitions`, `DELETE /transitions/{tid}` |
| **Approvals** | `/api/v1/approvals` | `GET /` (filter `pending`/`decided`), `POST /{id}/decision` |
| **Tasks** | `/api/v1/tasks` | `GET /`, `POST /`, `GET /{id}`, `PATCH /{id}`, `DELETE /{id}`, `POST /{id}/transition`, `GET /{id}/comments`, `POST /{id}/comments` |
| **Incidents** | `/api/v1/incidents` | `GET /`, `POST /`, `GET /{id}`, `PATCH /{id}`, `POST /{id}/acknowledge`, `POST /{id}/transition`, `POST /{id}/resolve`, `GET /{id}/comments`, `POST /{id}/comments` |
| **SLA Policies** | `/api/v1/sla-policies` | `GET /`, `POST /`, `PATCH /{id}`, `GET /incidents/{id}/sla` |
| **Files** | `/api/v1/files` | `POST /presign`, `POST /{id}/confirm`, `GET /?entity_type=&entity_id=`, `GET /{id}/download-url`, `DELETE /{id}` |
| **Notifications** | `/api/v1/notifications` & `/ws` | `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all`, `WS /ws/notifications?token=<short_lived_ws_token>` |
| **Analytics** | `/api/v1/analytics` | `GET /overview`, `GET /sla-compliance`, `GET /incident-trends`, `GET /workload`, `POST /exports/csv` |
| **Audit Logs** | `/api/v1/audit-logs` | `GET /` (filter by `actor_user_id`, `action`, `resource_type`, date range) |

---

## 17. Security Requirements

1. **Authentication & Token Hygiene:**
   - Passwords must meet minimum complexity (length $\ge 10$) and are hashed using **Argon2id**.
   - JWT access tokens expire in **15 minutes** and are signed using HS256/RS256 with secrets loaded from AWS Secrets Manager / SSM Parameter Store (never hardcoded).
   - Refresh tokens are rotated on every use; if a previously rotated token is replayed, all active refresh tokens in that user's session family are revoked immediately.
   - WebSocket handshakes use a single-use, 30-second WebSocket ticket obtained via `POST /api/v1/auth/ws-ticket` (or `Authorization` header subprotocol) so long-lived JWTs never appear in ALB/CloudWatch URL query logs.

2. **Authorization & Tenant Isolation:**
   - Every protected route requires an authenticated `Principal(user_id, organization_id, role_id, permissions)`.
   - All repository methods accept `organization_id` explicitly and include `WHERE organization_id = :org_id`.
   - Cross-tenant entity IDs return `404 Not Found` (or `403 Forbidden`) to prevent resource ID enumeration.

3. **Input Validation & File Upload Security:**
   - Strict Pydantic v2 validation prevents mass assignment (`extra="forbid"` on request schemas).
   - S3 pre-signed URLs enforce `Content-Type` allowlists (`image/png`, `image/jpeg`, `application/pdf`, `text/plain`, `text/csv`, `application/json`, `.log`) and `Content-Length` bounds (`1 B` to `25 MB`).
   - Uploaded filenames are sanitized and prefixed with a server-generated UUID to prevent path traversal or key collisions.

4. **Network, Transport & Infrastructure Security:**
   - TLS 1.2/1.3 terminated at the ALB using AWS ACM certificates; internal ECS containers and RDS instances sit inside private VPC subnets with no public IP addresses.
   - IAM roles follow **least privilege**: the ECS Task Role only receives `s3:PutObject`, `s3:GetObject`, `s3:HeadObject`, `s3:DeleteObject` on the CloudFlow bucket ARN and `sqs:SendMessage` on the CloudFlow SQS queue ARNs.
   - Strict CORS allowlist matching only the official React frontend domain.
   - Basic sliding-window rate limiting applied to `/auth/login`, `/auth/register`, and `/files/presign` endpoints to mitigate brute-force and resource exhaustion attacks.

---

## 18. AWS Deployment Architecture

### 18.1 Cloud Topology Overview

CloudFlow deploys inside a dedicated **Amazon VPC** spanning **two Availability Zones (AZ-a and AZ-b)** for high availability:

- **Public Subnets (AZ-a, AZ-b):** Host the internet-facing **Application Load Balancer (ALB)** and **NAT Gateways** (allowing private ECS tasks/Lambdas outbound AWS API access without public ingress).
- **Private App Subnets (AZ-a, AZ-b):** Host **Amazon ECS Fargate** tasks for both the React/Nginx frontend service and the FastAPI backend service, plus VPC-attached **AWS Lambda** functions (for RDS SLA evaluation).
- **Private DB Subnets (AZ-a, AZ-b):** Host **Amazon RDS for MySQL 8.0** (Primary in AZ-a, Multi-AZ Standby in AZ-b for production) accessible strictly on port `3306` from ECS and Lambda Security Groups.

### 18.2 AWS Deployment Diagram

```mermaid
flowchart TB
    Internet["Internet Users (Browser)"]
    ECR["Amazon ECR (Docker Images)"]
    CW["Amazon CloudWatch (Logs, Metrics & Alarms)"]
    IAM["AWS IAM (Least-Privilege Task & Lambda Roles)"]

    subgraph VPC["Amazon VPC (10.0.0.0/16)"]
        subgraph PubSub["Public Subnets (AZ-a & AZ-b)"]
            ALB["Application Load Balancer (TLS 1.3)"]
            NAT["NAT Gateway"]
        end

        subgraph AppSub["Private App Subnets (AZ-a & AZ-b)"]
            subgraph ECSCluster["Amazon ECS Cluster (Fargate + Auto Scaling)"]
                FE["Frontend Service (React + Nginx Tasks)"]
                BE["Backend Service (FastAPI Tasks)"]
            end
            LambdaSLA["AWS Lambda (SLA Breach Evaluator)"]
            LambdaNotify["AWS Lambda (SQS Notification & Export Worker)"]
        end

        subgraph DBSub["Private DB Subnets (AZ-a & AZ-b)"]
            RDS[("Amazon RDS MySQL 8.0 (Primary + Standby)")]
        end
    end

    S3[("Amazon S3 (Attachments & Exports)")]
    SQS["Amazon SQS (Notifications / Exports + DLQ)"]
    EB["Amazon EventBridge (Cron Every 2 Min)"]

    Internet -->|"HTTPS / WSS"| ALB
    Internet -->|"Pre-Signed HTTPS PUT/GET"| S3
    ALB -->|"Path /"| FE
    ALB -->|"Path /api/* and /ws/*"| BE
    ECR -.->|"Pull Images"| ECSCluster
    BE -->|"Port 3306"| RDS
    BE -->|"Pre-Signed URLs / HeadObject"| S3
    BE -->|"SendMessage"| SQS
    EB -->|"Trigger"| LambdaSLA
    LambdaSLA -->|"Scan & Update SLAs"| RDS
    LambdaSLA -->|"Publish Breach Events"| SQS
    SQS -->|"Poll Batch"| LambdaNotify
    LambdaNotify -->|"Write Reports"| S3
    BE & LambdaSLA & LambdaNotify -->|"Ship Logs/Metrics"| CW
    IAM -.->|"Authorizes"| ECSCluster & LambdaSLA & LambdaNotify
```

### 18.3 ECS Auto Scaling & ALB Routing Strategy

- **ALB Listener Rules (Port 443 HTTPS):**
  - `/api/*` and `/ws/*` $\to$ Forward to **Backend Target Group** (health check: `GET /api/v1/health/ready`, stickiness enabled for WebSocket upgrade stability).
  - `/*` (default) $\to$ Forward to **Frontend Target Group** (Nginx serving static Vite/React bundle).
- **ECS Fargate Sizing & Scaling Policies:**
  - **Backend Task Definition:** `0.5 vCPU`, `1 GB RAM` (baseline), `desired_count = 2` (1 per AZ).
  - **Target Tracking Auto Scaling:** Scale out when average CPU exceeds `65%` or ALB `RequestCountPerTarget` exceeds `500 req/min`; scale up to `max_capacity = 8` tasks with a `60s` scale-out cooldown and `300s` scale-in cooldown.

---

## 19. Docker Containerization Strategy

Containerization ensures identical runtime behavior between local developer machines and AWS ECS Fargate.

### 19.1 Multi-Stage Docker Builds

1. **Backend Image (`backend/Dockerfile`):**
   - **Builder Stage (`python:3.12-slim`):** Installs build dependencies and compiles Python wheels (`uv` or `pip wheel`) from `requirements.txt` / `pyproject.toml`.
   - **Runtime Stage (`python:3.12-slim`):** Copies only pre-built wheels and application source (`app/`, `alembic/`), creates an unprivileged non-root user (`appuser`), exposes port `8000`, and runs `uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers`.
   - **Image Size Target:** $< 220\text{ MB}$ using `.dockerignore` (excluding `.git`, tests, `.venv`, local docs).

2. **Frontend Image (`frontend/Dockerfile`):**
   - **Builder Stage (`node:20-alpine`):** Installs npm packages (`npm ci`) and executes `npm run build` to compile TypeScript + Tailwind CSS into static assets.
   - **Runtime Stage (`nginx:1.27-alpine`):** Copies compiled `dist/` assets and a custom `nginx.conf` configured for React Router SPA fallback (`try_files $uri /index.html;`) and gzip compression, exposing port `80`.

### 19.2 Local Development Orchestration (`docker-compose.yml`)

To avoid AWS costs during day-to-day development and academic demonstrations, `docker-compose.yml` provisions:
- `db`: `mysql:8.0` with persistent named volume and `healthcheck` (`mysqladmin ping`).
- `localstack` (optional local AWS emulator for S3 & SQS): Emulates S3 pre-signed URLs and SQS queues locally so the FastAPI app uses the exact same `boto3` code path locally and on AWS.
- `backend`: FastAPI service (`depends_on: db` healthy), running Alembic migrations on startup in dev mode.
- `worker`: Local Python runner consuming the local SQS queue and running periodic SLA evaluation (mirroring AWS Lambda behavior locally).
- `frontend`: Vite dev server (or Nginx build) exposing port `5173` / `80`.

---

## 20. Testing Strategy

CloudFlow adopts a multi-layered testing pyramid automated via `pytest` (backend) and `Vitest` / `Playwright` (frontend):

| Test Layer | Tools & Scope | Key Verification Targets |
| :--- | :--- | :--- |
| **1. Unit Tests** | `pytest`, `unittest.mock` | Dynamic workflow state-machine transition validation, approval gate branching, SLA due-date calculation, password hashing, and Pydantic schema validation. |
| **2. API Integration Tests** | `pytest`, `httpx.AsyncClient`, Test MySQL 8.0 container/DB | End-to-end HTTP flows across all 12 modules, Alembic migrations up/down, DB constraint enforcement, and optimistic locking conflict handling (`409`). |
| **3. Security & Multi-Tenant Isolation Tests** | `pytest` negative test suite | Verify Tenant A cannot read, transition, comment on, or generate S3 download URLs for Tenant B's tasks, incidents, or files; verify RBAC `403` enforcement for every role/permission pair. |
| **4. Async, WebSocket & Worker Tests** | `pytest-asyncio`, FastAPI `WebSocketTestSession`, moto/LocalStack | Verify WebSocket ticket auth, real-time notification broadcast on incident creation, S3 pre-signed confirmation flow, and idempotent SLA breach detection without duplicate alerts. |
| **5. Frontend Component & E2E Tests** | `Vitest`, React Testing Library, `Playwright` | Role-gated UI rendering, Kanban/workflow transition modal flows, incident reporting form validation, and critical end-to-end user journeys. |
| **6. Load & Resilience Testing** | `Locust` or `k6` | Simulate concurrent incident creation and dashboard queries against ECS/Docker setup to validate `p95 < 250 ms` target and verify ECS Auto Scaling triggers. |

---

## 21. Project Limitations and Future Enhancements

### 21.1 Current Project Limitations

1. **Single-Region Deployment:** The baseline AWS deployment runs in one AWS region; cross-region disaster recovery is not included in the initial academic budget.
2. **In-Memory WebSocket Scaling Constraint:** While single-task WebSocket management works natively in FastAPI, horizontal scaling beyond one ECS task requires enabling ALB session stickiness and, for cross-task message broadcasting, adding a lightweight pub/sub backplane (such as Amazon ElastiCache Redis) in production scale-out.
3. **Simulated/Basic Email Delivery in Local Dev:** Unless verified with an external SMTP/Amazon SES domain identity in AWS, email notifications operate in sandbox/log mode during local academic evaluation.
4. **Calendar-Time SLA Clocks:** Initial SLA calculations operate on $24\times7$ UTC minutes rather than tenant-specific business-hour calendars and public holiday exclusions.

### 21.2 Future Enhancements

1. **Microservices Extraction:** Decouple the SLA Evaluator, Notification Dispatcher, and Analytics Engine into standalone services communicating over Amazon EventBridge and RDS Read Replicas.
2. **ElastiCache Redis Pub/Sub Integration:** Introduce Redis Pub/Sub for distributed WebSocket connection fan-out across multi-node ECS Fargate clusters and distributed rate limiting.
3. **Business-Hours SLA Schedules:** Support tenant-configurable working-hour calendars (e.g., Monday–Friday 09:00–18:00 in organization timezone) for `SEV-3` / `SEV-4` SLAs.
4. **Enterprise SSO & Webhooks:** Add SAML 2.0 / OIDC authentication and outbound signed webhooks for Slack, Microsoft Teams, and PagerDuty integration.
5. **AI-Assisted Incident Triage:** Leverage historical `incidents` and `root_cause_summary` records to suggest probable severity, impacted project, and similar past resolutions.

---

*End of Phase 1 Documentation — Prepared for Architectural & Academic Review prior to Phase 2 Implementation.*
