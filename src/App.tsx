import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./components/theme-provider";
import { Toaster } from "./components/ui/toaster";
import AppLayout from "./components/layout/AppLayout";
import QueryPage from "./pages/QueryPage";

import NotesPage from "./pages/NotesPage";
import NoteDetailPage from "./pages/NoteDetailPage";
import ArticlesPage from "./pages/ArticlesPage";
import ArticleDetailPage from "./pages/ArticleDetailPage";
import QueryResultDetailPage from "./pages/QueryResultDetailPage";
import GraphPage from "./pages/GraphPage";
import JobsPage from "./pages/JobsPage";
import LogsPage from "./pages/LogsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system" storageKey="kb-theme">
        <Router>
          <Routes>
            <Route path="/" element={<AppLayout />}>
              <Route index element={<QueryPage />} />
              <Route path="query/:id" element={<QueryResultDetailPage />} />
              <Route path="articles" element={<ArticlesPage />} />
              <Route path="articles/:id" element={<ArticleDetailPage />} />
              <Route path="notes" element={<NotesPage />} />
              <Route path="notes/:id" element={<NoteDetailPage />} />
              <Route path="graph" element={<GraphPage />} />
              <Route path="jobs" element={<JobsPage />} />
              <Route path="logs" element={<LogsPage />} />
            </Route>
          </Routes>
        </Router>
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;