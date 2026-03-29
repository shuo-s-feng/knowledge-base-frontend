# Frontend Implementation Plan: Knowledge Base

## Summary
This plan outlines the steps to build the frontend website for the Knowledge Base system. Based on user preferences, we will use **Vite + React (TypeScript)**, **Tailwind CSS + shadcn/ui** for styling, and include **Dark Mode** support. The application will interface with the provided Django backend API to ingest content, query the knowledge base, and browse notes, using **TanStack Query** for data fetching and async job polling.

## Current State Analysis
- **Repository State**: Empty, containing only the `docs/frontend-handoff.md` file.
- **Backend Status**: API-only Django backend (expected to run at `http://localhost:8000/api/`). No authentication for MVP.
- **Key Requirements**: Async ingestion with 2-3s polling, Markdown rendering for answers, complex query responses (provenance, conflicts), and 5 main UI screens.

## Proposed Changes

### Phase 1: Project Bootstrap & Configuration
- **Initialize Vite React Project**: Run `npm create vite@latest . -- --template react-ts` in the root directory.
- **Install Core Dependencies**:
  - Routing: `react-router-dom`
  - Data Fetching: `@tanstack/react-query`, `axios`
  - Markdown: `react-markdown`, `remark-gfm`
  - Styling/Icons: `tailwindcss`, `postcss`, `autoprefixer`, `lucide-react`
- **Setup shadcn/ui & Theming**:
  - Initialize Tailwind and shadcn/ui (`npx shadcn@latest init`).
  - Install required shadcn components (button, input, textarea, card, badge, progress, tabs, select, skeleton, toast).
  - Implement a `ThemeProvider` for Light/Dark/System mode toggling.

### Phase 2: API Client & State Management
- **API Setup (`src/api/client.ts`)**: Configure Axios instance with `baseURL: 'http://localhost:8000/api/'`.
- **Services (`src/api/services.ts`)**: Define TypeScript interfaces for requests/responses (e.g., `NoteFile`, `IngestionJob`, `QueryResponse`) based on the handoff doc.
- **Custom Hooks (`src/hooks/`)**:
  - `useQueryKB`: Mutation for `POST /api/query`.
  - `useIngest`: Mutations for `POST /api/ingest/raw` and `POST /api/ingest/file`.
  - `useJobPolling`: Query with `refetchInterval` to poll `GET /api/jobs/{job_id}` until completed/failed.
  - `useNote`: Query for `GET /api/notes/{note_id}`.

### Phase 3: Application Layout & Routing
- **Routing Setup (`src/App.tsx`)**:
  - `/` - Query Interface (Home)
  - `/ingest` - Ingest Panel & Job Monitor
  - `/notes` - Note Browser
  - `/notes/:id` - Note Detail
- **App Layout (`src/components/layout/`)**:
  - `Sidebar` / `Navbar`: Navigation links and Theme Toggle.
  - `MainContent`: Container for page content.

### Phase 4: Develop UI Screens
1. **Query Interface (`src/pages/QueryPage.tsx`)**:
   - Large search input with an "Advanced" dropdown for Retrieval Modes (`auto`, `semantic`, etc.).
   - Results area rendering `answer` using `react-markdown`.
   - Sidebar/Cards for `supporting_notes` and `provenance`.
   - Alerts for `conflicts` and display of `latency_ms`.
2. **Ingest Panel & Job Monitor (`src/pages/IngestPage.tsx`)**:
   - Tabs to switch between "Raw Text" and "File Upload".
   - Form submission triggering the ingestion mutation.
   - Inline Job Monitor tracking active jobs with progress bars (polling `status`).
3. **Note Browser (`src/pages/NotesPage.tsx`)**:
   - Grid/List view of notes. *Note: As the API spec lacks a `GET /api/notes` list endpoint, we will mock this list initially or assume an endpoint exists.*
4. **Note Detail (`src/pages/NoteDetailPage.tsx`)**:
   - Fetch and display full Markdown content.
   - Metadata sidebar showing status, tags, source URI, and timestamps.
   - A "Reindex" button to trigger `POST /api/reindex/{note_id}`.

## Assumptions & Decisions
- **Framework Choices**: Vite + React SPA was selected for simplicity and speed. Tailwind + shadcn/ui chosen for modern, customizable components. Dark mode will be fully supported.
- **API Discrepancy**: The handoff document mentions a "Note Browser" but does not define a `GET /api/notes` endpoint. We assume it exists or will be added, and will implement a basic version of it that can be easily hooked up later.
- **CORS**: We assume the backend team will configure CORS to allow `localhost:5173` (Vite's default port) to communicate with `localhost:8000`.

## Verification Steps
1. Run `npm run dev` to verify the Vite development server starts successfully.
2. Verify routing works between Query, Ingest, and Notes pages.
3. Verify Dark Mode toggle changes the application theme.
4. Verify TanStack Query is properly configured and can mock a successful API request.
5. Review component layouts against the suggested UI screens in the handoff document.