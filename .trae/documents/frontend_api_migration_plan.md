# Frontend API Migration Plan

## Summary
Update the frontend to align with the new backend API endpoints documented in `frontend-handoff.md`. This plan replaces the deprecated "ingestion" workflow with the new "article creation" API, refactors types, cleans up deprecated hooks, replaces the "Ingest" page with an "Article Composer", and consolidates the article creation flow to ensure async job details are always visible. It also handles new error states like duplicate-content conflicts.

## Current State Analysis
- `src/types/index.ts` contains the deprecated `IngestRawRequest` and an outdated `job_type` enum in `IngestionJob`.
- `src/hooks/useApi.ts` contains deprecated `useIngestRaw` and `useIngestFile` mutations.
- `src/pages/IngestPage.tsx` relies on deprecated endpoints and includes a file upload functionality that the new `POST /api/articles` endpoint does not support natively (it expects JSON).
- `src/pages/ArticlesPage.tsx` currently has an inline modal for creating articles, which does not display the async job progress UI.
- The Navigation menu (`AppLayout.tsx`) and Routing (`App.tsx`) still use the term "Ingest".
- The Job Polling UI in `ArticleDetailPage.tsx` and `IngestPage.tsx` does not extract or display duplicate-content conflicts, which are now surfaced via `result.conflict` when a job fails.

## Proposed Changes

1. **Types Cleanup (`src/types/index.ts`)**:
   - Update `IngestionJob`'s `job_type` union to: `'create_article' | 'update_article' | 'delete_article' | 'reindex_note' | 'rebuild_graph' | 'rebuild_vectors'`.
   - Add an optional `result?: any;` field to `IngestionJob` to capture conflict metadata.
   - Remove the deprecated `IngestRawRequest` interface.

2. **API Hooks Cleanup (`src/hooks/useApi.ts`)**:
   - Remove the `useIngestRaw` and `useIngestFile` hooks.
   - Retain the existing `useCreateArticle` hook, as it correctly points to `POST /api/articles`.

3. **Refactor IngestPage to ArticleComposerPage (`src/pages/ArticleComposerPage.tsx`)**:
   - Rename `IngestPage.tsx` to `ArticleComposerPage.tsx` (matching the "Article Composer" screen suggested in the handoff doc).
   - Change page titles and descriptions from "Ingest Content" to "Compose Article".
   - Remove the "File Upload" tab entirely, leaving a dedicated raw text pasting area.
   - Replace the `useIngestRaw` mutation call with `useCreateArticle`.
   - Enhance the job monitor UI within this page to check for and render `jobStatus?.result?.conflict` if a job fails due to duplicate content.

4. **Consolidate Article Creation (`src/pages/ArticlesPage.tsx`)**:
   - Remove the "Create Article" modal (`Dialog`) entirely.
   - Change the "Add Article" button to be a link (`<Link to="/compose">`) that redirects users to the dedicated Composer page. This ensures users always see the async job progress UI when creating a new article.

5. **Update Routing and Navigation (`src/App.tsx`, `src/components/layout/AppLayout.tsx`)**:
   - In `App.tsx`, replace the `IngestPage` route (`/ingest`) with `ArticleComposerPage` (`/compose`).
   - In `AppLayout.tsx`, change the navigation label from "Ingest" to "Compose" with the path `/compose`. Change the icon from `Database` to `Edit` (from `lucide-react`).

6. **Enhance Job Polling UI globally (`src/pages/ArticleDetailPage.tsx`)**:
   - Update the active job polling block in the article detail view to display `jobStatus?.result?.conflict` (e.g., "Conflict: Duplicate content detected") when a job fails (`jobStatus.status === 'failed'`).

## Assumptions & Decisions
- The backend's `POST /api/articles` no longer accepts `multipart/form-data` for files based on the API spec, so the file upload UI tab will be removed entirely from the Composer page.
- "Compose" is a more user-friendly and accurate term than "Ingest" now that the system focuses heavily on Article entities.
- Consolidating creation to the `/compose` route provides a better UX by ensuring the async job monitor is always visible during the creation process.

## Verification Steps
- Verify TypeScript compiles without errors after removing deprecated types and hooks.
- Test routing to `/compose` and ensure the Article Composer loads successfully without the file upload tab.
- Ensure clicking "Add Article" on the Articles list page correctly redirects to `/compose`.
- Ensure submitting a new article hits `POST /api/articles` and begins polling `GET /api/jobs/{job_id}` correctly, showing the async job details UI.
- Verify that duplicate-content conflict messages render correctly on both the Composer and Article Detail pages if an async job fails.