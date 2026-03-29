# Workspace

## Overview

Window Cleaning CRM — a full-stack business management app for window cleaning companies. Built with React + Vite frontend and Express backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui, React Query, Wouter

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (jobs + customers routes)
│   └── crm/                # React + Vite CRM frontend (Dashboard, Calendar, Customers, Add Job)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           ├── customers.ts  # Customers table
│           └── jobs.ts       # Jobs table
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## CRM Features

- **Dashboard**: Stats overview (jobs today, scheduled, completed, customers) + recent jobs
- **Calendar**: Monthly calendar view with blue job blocks per day, click to view/edit
- **Customers**: Customer list with card view, click for detail + their job history
- **Add Job**: Form to schedule a new window cleaning job

## Database Schema

### customers
- id, name, phone, address, notes, created_at

### jobs
- id, customer_name, address, phone, notes, date, time, status (Scheduled/Completed/Cancelled), created_at

## API Routes

- `GET/POST /api/customers` — list / create customers
- `GET/PUT/DELETE /api/customers/:id` — get / update / delete customer
- `GET/POST /api/jobs` — list / create jobs
- `GET/PUT/DELETE /api/jobs/:id` — get / update / delete job

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. Run `pnpm run typecheck` from root.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
