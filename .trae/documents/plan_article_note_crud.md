# Integration Plan: Articles CRUD and Notes UD

## Summary
Based on the updated `docs/frontend-handoff.md`, this plan outlines the integration of CRUD operations for Articles and Update/Delete operations for Notes. We will update the types, expand the React Query hooks, add UI controls to existing Note pages, and create new views for Article management.

## Current State Analysis
- **API Client:** `src/hooks/useApi.ts` currently handles read-only actions for notes and query history, plus basic raw/file ingest.
- **Types:** `src/types/index.ts` lacks definitions for Articles and Update payloads.
- **UI:** The application has routes for Query, Ingest, Notes, and Note Detail, but no interface for Articles or for editing/deleting Notes.

## Proposed Changes

### 1. Update Types (`src/types/index.ts`)
- Add `Article` interface (including fields like `article_id`, `raw_text`, `note_count`, and `notes`).
- Add `CreateArticleRequest`, `UpdateArticleRequest`, and `UpdateNoteRequest` interfaces to match the new API specifications.

### 2. Expand API Hooks (`src/hooks/useApi.ts`)
- **Notes:** Add `useUpdateNote` (PUT) and `useDeleteNote` (DELETE) mutations.
- **Articles:** Add `useArticlesList` (GET), `useArticle` (GET), `useCreateArticle` (POST), `useUpdateArticle` (PUT), and `useDeleteArticle` (DELETE).
- Invalidate appropriate queries (`['notes']`, `['articles']`, etc.) on success.

### 3. Enhance Notes UI (`src/pages/NoteDetailPage.tsx`)
- Add "Edit" and "Delete" buttons to the header.
- **Edit Mode:** Implement an inline editing state. When active, replace the Markdown body and metadata display with form inputs (`Textarea` for body, `Input` for title/tags/status/etc.).
- **Delete Action:** Add a deletion flow with a standard `window.confirm`. On success, redirect the user back to `/notes`.

### 4. Create Articles UI
- **`src/pages/ArticlesPage.tsx`:** 
  - Build a list view (similar to `NotesPage.tsx`) displaying articles.
  - Include a "Create Article" button that opens a simple creation dialog (using `src/components/ui/dialog.tsx`).
- **`src/pages/ArticleDetailPage.tsx`:**
  - Display article metadata, `raw_text`, and a list of associated child notes.
  - Add "Edit" and "Delete" actions.
  - *Note:* Updating `raw_text` triggers an async job (returns 202). We will reuse `useJobPolling` here to show progress when `raw_text` is modified.

### 5. Update Navigation & Routing
- **`src/App.tsx`:** Register new routes `<Route path="articles" element={<ArticlesPage />} />` and `<Route path="articles/:id" element={<ArticleDetailPage />} />`.
- **`src/components/layout/AppLayout.tsx`:** Add a new "Articles" navigation item (using the `FileText` icon from `lucide-react`) to the sidebar and mobile nav.

## Assumptions & Decisions
- **Inline Editing:** For both Notes and Articles, we will use an inline edit toggle rather than complex modals, as text bodies can be quite large.
- **Delete Confirmation:** We will use `window.confirm` for delete operations to keep the implementation straightforward and lightweight.
- **Job Polling:** We assume that if `PUT /api/articles/{article_id}` returns a `job_id`, the UI will display the inline job monitor just like `IngestPage`.

## Verification Steps
1. Verify TypeScript compilation passes with the new types.
2. Ensure the "Articles" link appears in the sidebar and navigates correctly.
3. Test creating, viewing, editing, and deleting an Article via the new UI.
4. Test editing and deleting a Note from `NoteDetailPage`.
5. Verify that updating an article's `raw_text` correctly shows the polling progress indicator.
