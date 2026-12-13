# CloudFlow Frontend

Modern, multi-tenant React + TypeScript + Tailwind CSS web application for **CloudFlow** (Workflow & Incident Management Platform).

## Current Status: Task 1 – Frontend Project Setup

- Vite + React 18 + strict TypeScript (`tsconfig.app.json`)
- Tailwind CSS with CloudFlow brand & surface tokens (`tailwind.config.ts`)
- `@tanstack/react-query` and `react-router-dom` root providers (`src/main.tsx`)
- Modular folder structure (`components/`, `pages/`, `layouts/`, `hooks/`, `services/`, `api/`, `context/`, `types/`, `schemas/`, `routes/`, `utils/`)
- Backend-aligned TypeScript envelope types (`src/types/api.ts`)

## Local Setup

```powershell
cd d:\CloudFlow\cloudflow-frontend
Copy-Item .env.example .env
npm install
npm run dev
```

## Available Scripts

- `npm run dev` — Start Vite development server on port `5173`
- `npm run build` — Run strict TypeScript check (`tsc -b`) and build production bundle
- `npm run typecheck` — Run TypeScript type checking without emitting files
- `npm run test` — Run Vitest test suite
