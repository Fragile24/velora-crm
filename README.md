# Velora CRM

Full-stack CRM monorepo built with **Next.js** (React 19, Tailwind CSS, `ui-sdk`), **NestJS**, **Prisma**, and **PostgreSQL**.

## Project Structure

```text
velora-crm/
├── apps/
│   ├── api/          # NestJS 12 + Prisma 7 + PostgreSQL API (http://localhost:4000/api)
│   └── web/          # Next.js 16 + React 19 + Tailwind CSS + ui-sdk (http://localhost:3000)
├── docker-compose.yml
└── package.json
```

## Quick Start

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment variables

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### 3. Start PostgreSQL

```bash
npm run db:up
```

### 4. Generate Prisma client & run migrations

```bash
npm run db:generate
npm run db:migrate
```

### 5. Run both apps in development

```bash
npm run dev
```

- Web: `http://localhost:3000`
- API Health: `http://localhost:4000/api/health`
- API Contacts: `http://localhost:4000/api/contacts`

## Useful Scripts

- `npm run dev` — Start NestJS API and Next.js web app together
- `npm run build` — Generate Prisma client and build both apps
- `npm run db:up` / `npm run db:down` — Start or stop PostgreSQL via Docker Compose
- `npm run db:generate` — Generate Prisma client
- `npm run db:migrate` — Run Prisma migrations
- `npm run db:studio` — Open Prisma Studio
