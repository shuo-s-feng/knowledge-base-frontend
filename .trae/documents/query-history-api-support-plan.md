# Plan: Support Query History APIs in Frontend

## Summary
Integrate the newly added Query History CRUD APIs into the frontend. The main objective is to add a History Panel within the `QueryPage` that allows users to view past queries, load them into the main view, delete them, and copy their markdown content to the clipboard.

## Current State Analysis
- **Data Models**: `src/types/index.ts` lacks the types for the new query results (`QueryLog`).
- **API Hooks**: `src/hooks/useApi.ts` is missing hooks to fetch (`GET`), update (`PUT`), and delete (`DELETE`) query results.
- **UI**: `src/pages/QueryPage.tsx` currently has a single-column layout for searching and displaying the immediate result. It doesn't persist the view of past queries or provide ways to browse history, nor does it have a "copy to clipboard" button for the answer.

## Proposed Changes

### 1. Update Types (`src/types/index.ts`)
- Add a new interface `QueryResultItem` matching the backend schema:
  - `query_id`, `query_text`, `retrieval_mode`, `answer`, `summary`, `supporting_notes`, `provenance`, `conflicts`, `latency_ms`, `result_count`, `top_k`, `created_at`.

### 2. Add API Hooks (`src/hooks/useApi.ts`)
- `useQueryResults()`: A `useQuery` hook fetching `GET /api/query-results`.
- `useDeleteQueryResult()`: A `useMutation` hook calling `DELETE /api/query-results/{query_id}` and invalidating the `['query-results']` query cache.
- Update `useQueryKB()` (the `POST /api/query` hook) to invalidate the `['query-results']` query cache on success, so the history panel automatically updates when a new query is asked.

### 3. Update Query Page UI (`src/pages/QueryPage.tsx`)
- **Layout Refactoring**:
  - Split the page into a two-column layout (e.g. using CSS Grid or Flexbox): a left sidebar for the "History Panel" (e.g., `w-64` or `w-80`) and the main content area for the search form and results.
- **History Panel Component**:
  - Fetch history using `useQueryResults()`.
  - Display a list of past queries (showing `query_text` and a formatted `created_at` date).
  - Add a "Delete" button (trash icon) next to each history item, triggering `useDeleteQueryResult()`.
  - Clicking a history item updates a new local state `activeResult` to display that item's data in the main view.
- **Main View Updates**:
  - Replace the direct reliance on `mutation.data` with a local state (e.g., `activeResult` of type `QueryResultItem | QueryResponse`) that gets set either when a new query succeeds or when a history item is clicked.
  - Add a "Copy" button (using `lucide-react` Copy icon and the browser's Clipboard API) to the Answer card header, allowing users to copy the markdown `answer`.
  - Update the query form's input to reflect the `query_text` of the `activeResult` if selected from history.

## Assumptions & Decisions
- **Pagination**: We assume `GET /api/query-results` returns a flat JSON array of results based on the API docs, not a paginated object. If it is paginated later, we can adapt the hook.
- **Editing**: Based on user preference, we are skipping the implementation of the `PUT` endpoint for now. Users can only view and delete history.
- **Data Fetching**: The list endpoint returns the full answer and provenance, so clicking a history item doesn't require an additional `GET /api/query-results/{query_id}` call; we can just use the data from the list.

## Verification Steps
1. Verify the History Panel populates with past queries on load.
2. Verify that submitting a new query adds it to the History Panel automatically.
3. Verify that clicking a past query loads its details (answer, provenance, conflicts) into the main view.
4. Verify that deleting a query removes it from the list and clears the main view if it was currently selected.
5. Verify the "Copy" button successfully copies the markdown text to the clipboard.