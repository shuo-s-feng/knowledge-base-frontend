import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/client';
import type {
  Article,
  CreateArticleRequest,
  GraphData,
  IngestionJob,
  JobResponse,
  NoteFile,
  QueryRequest,
  QueryResultItem,
  UpdateArticleRequest,
  UpdateNoteRequest,
} from '../types';

// Query Hook — kicks off a background job
export const useQueryKB = () => {
  return useMutation({
    mutationFn: async (data: QueryRequest): Promise<JobResponse> => {
      const response = await apiClient.post<JobResponse>('/query', data);
      return response.data;
    },
  });
};

// Polling Job Status Hook
export const useJobPolling = (jobId: string | null) => {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: async (): Promise<IngestionJob> => {
      const response = await apiClient.get<IngestionJob>(`/jobs/${jobId}`);
      return response.data;
    },
    enabled: !!jobId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'completed' || status === 'failed') {
        return false; // Stop polling
      }
      return 1000; // Poll every 1s for responsive feedback
    },
    refetchIntervalInBackground: true, // Keep polling even when tab is in background
  });
};

// Fetch Single Note Hook
export const useNote = (noteId: string | undefined) => {
  return useQuery({
    queryKey: ['note', noteId],
    queryFn: async (): Promise<NoteFile> => {
      const response = await apiClient.get<NoteFile>(`/notes/${noteId}`);
      return response.data;
    },
    enabled: !!noteId,
  });
};

// Reindex Note Hook
export const useReindexNote = () => {
  return useMutation({
    mutationFn: async (noteId: string): Promise<JobResponse> => {
      const response = await apiClient.post<JobResponse>(`/reindex/${noteId}`);
      return response.data;
    },
  });
};

// Health Check
export const useHealthCheck = () => {
  return useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const response = await apiClient.get('/health');
      return response.data;
    },
  });
};

export const useNotesList = () => {
  return useQuery({
    queryKey: ['notes'],
    queryFn: async (): Promise<NoteFile[]> => {
      const response = await apiClient.get<NoteFile[]>('/notes');
      return response.data;
    },
  });
};

// Single Query Result Hook
export const useQueryResult = (queryId: string | undefined) => {
  return useQuery({
    queryKey: ['query-result', queryId],
    queryFn: async (): Promise<QueryResultItem> => {
      const response = await apiClient.get<QueryResultItem>(`/query-results/${queryId}`);
      return response.data;
    },
    enabled: !!queryId,
  });
};

// Query History Hooks
export const useQueryResults = () => {
  return useQuery({
    queryKey: ['query-results'],
    queryFn: async (): Promise<QueryResultItem[]> => {
      const response = await apiClient.get<QueryResultItem[]>('/query-results');
      return response.data;
    },
  });
};

export const useDeleteQueryResult = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (queryId: string): Promise<void> => {
      await apiClient.delete(`/query-results/${queryId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['query-results'] });
    },
  });
};

// --- Jobs List Hook ---

export const useJobsList = (status?: string, jobType?: string) => {
  return useQuery({
    queryKey: ['jobs', status, jobType],
    queryFn: async (): Promise<IngestionJob[]> => {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (jobType) params.set('job_type', jobType);
      const qs = params.toString();
      const response = await apiClient.get<IngestionJob[]>(`/jobs${qs ? `?${qs}` : ''}`);
      return response.data;
    },
    refetchInterval: 5000,
  });
};

// --- Note UD Hooks ---

export const useUpdateNote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ noteId, data }: { noteId: string; data: UpdateNoteRequest }): Promise<NoteFile> => {
      const response = await apiClient.put<NoteFile>(`/notes/${noteId}`, data);
      return response.data;
    },
    onSuccess: (_, { noteId }) => {
      queryClient.invalidateQueries({ queryKey: ['note', noteId] });
      queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });
};

export const useDeleteNote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (noteId: string): Promise<void> => {
      await apiClient.delete(`/notes/${noteId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });
};

// --- Article CRUD Hooks ---

export const useArticlesList = () => {
  return useQuery({
    queryKey: ['articles'],
    queryFn: async (): Promise<Article[]> => {
      const response = await apiClient.get<Article[]>('/articles');
      return response.data;
    },
  });
};

export const useArticle = (articleId: string | undefined) => {
  return useQuery({
    queryKey: ['article', articleId],
    queryFn: async (): Promise<Article> => {
      const response = await apiClient.get<Article>(`/articles/${articleId}`);
      return response.data;
    },
    enabled: !!articleId,
  });
};

export const useActiveArticleJob = (articleId: string | undefined) => {
  return useQuery({
    queryKey: ['article-active-job', articleId],
    queryFn: async (): Promise<IngestionJob | null> => {
      const response = await apiClient.get(`/articles/${articleId}/active-job`);
      if (response.status === 204) return null;
      return response.data;
    },
    enabled: !!articleId,
    staleTime: 0,
    refetchOnMount: 'always' as const,
    retry: false,
  });
};

export const useCreateArticle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateArticleRequest): Promise<JobResponse & { article_id: string }> => {
      const response = await apiClient.post<JobResponse & { article_id: string }>('/articles', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
  });
};

export const useUpdateArticle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ articleId, data }: { articleId: string; data: UpdateArticleRequest }): Promise<{ article_id: string; title: string; status: string; updated_at: string; job_id?: string }> => {
      const response = await apiClient.put(`/articles/${articleId}`, data);
      return response.data;
    },
    onSuccess: (_, { articleId }) => {
      queryClient.invalidateQueries({ queryKey: ['article', articleId] });
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
  });
};

export const useDeleteArticle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (articleId: string): Promise<JobResponse> => {
      const response = await apiClient.delete<JobResponse>(`/articles/${articleId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
  });
};

// --- Graph Data Hooks ---

export const useGraphData = () => {
  return useQuery({
    queryKey: ['graph'],
    queryFn: async (): Promise<GraphData> => {
      const response = await apiClient.get<GraphData>('/graph');
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useArticleGraph = (articleId: string | undefined) => {
  return useQuery({
    queryKey: ['article-graph', articleId],
    queryFn: async (): Promise<GraphData> => {
      const response = await apiClient.get<GraphData>(`/articles/${articleId}/graph`);
      return response.data;
    },
    enabled: !!articleId,
    staleTime: 60_000,
  });
};
