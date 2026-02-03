# YearWallet / Мой Год

## Overview

YearWallet is a personal finance tracking application that provides yearly and monthly views of income and expenses. Users can track transactions, categorize spending, mark optional expenses, and view analytics with charts. The app features a Russian-language interface with a modern, animated UI.

**Core Features:**
- Yearly dashboard with 12 month cards showing income/expense/delta
- Monthly detail view with two main tabs: Tasks (default) and Finance
- **Task Management**: Create, edit, delete, and toggle completion of daily tasks
- Transaction management (income/expense, categories, optional spending flag)
- Balance tracking with configurable initial balance
- Analytics page with pie charts for spending categories and needs vs wants analysis
- **PWA Support**: Installable as desktop/mobile app
- **Fully Offline**: All data stored locally in IndexedDB (no server required)
- **Data Backup**: Export/Import functionality to save and restore data as JSON files

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query (React Query) for server state
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Charts**: Recharts for analytics visualizations
- **Date Handling**: date-fns for formatting and manipulation

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful JSON API under `/api` prefix
- **Build**: Vite for client, esbuild for server bundling

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` (shared between client/server)
- **Validation**: Zod schemas with drizzle-zod integration
- **Database**: PostgreSQL (connection via DATABASE_URL environment variable)

### Project Structure
```
client/           # React frontend
  public/         # Static assets, PWA manifest, service worker, icons
  src/
    components/   # React components including shadcn/ui
    pages/        # Route pages (Home, MonthDetail, Analytics)
    hooks/        # Custom React hooks for data fetching
    lib/          # Utilities (queryClient, utils, offlineStorage, syncService)
server/           # Express backend
  index.ts        # Entry point
  routes.ts       # API route definitions
  storage.ts      # Database access layer
  db.ts           # Drizzle database connection
shared/           # Shared code between client/server
  schema.ts       # Drizzle schema definitions
  routes.ts       # API route contracts with Zod schemas
```

### Key Design Patterns
- **API Contracts**: Routes defined in `shared/routes.ts` with Zod schemas for type-safe request/response handling
- **Storage Abstraction**: `IStorage` interface in `server/storage.ts` for database operations
- **Component Library**: shadcn/ui components in `client/src/components/ui/`
- **Currency Handling**: Amounts stored in cents (smallest unit) to avoid floating point issues
- **Local Storage**: IndexedDB for data persistence via `client/src/lib/offlineStorage.ts` (fully offline, no server needed)

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connected via `DATABASE_URL` environment variable
- **Session Storage**: connect-pg-simple for Express sessions (if auth is added)

### UI Component Libraries
- **shadcn/ui**: Pre-built accessible components using Radix UI primitives
- **Radix UI**: Underlying headless UI primitives for dialogs, tooltips, etc.

### Development Tools
- **Vite**: Development server with HMR for frontend
- **Drizzle Kit**: Database migrations via `npm run db:push`
- **Replit Plugins**: Runtime error overlay, cartographer, dev banner for Replit environment