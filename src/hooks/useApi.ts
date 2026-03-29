import { useQuery, useMutation } from '@tanstack/react-query';
import apiClient from '../api/client';
import type {
  IngestionJob,
  IngestRawRequest,
  JobResponse,
  NoteFile,
  QueryRequest,
  QueryResponse,
} from '../types';

// Query Hook
export const useQueryKB = () => {
  return useMutation({
    mutationFn: async (data: QueryRequest): Promise<QueryResponse> => {
      const response = await apiClient.post<QueryResponse>('/query', data);
      return response.data;
    },
  });
};

// Ingest Raw Text Hook
export const useIngestRaw = () => {
  return useMutation({
    mutationFn: async (data: IngestRawRequest): Promise<JobResponse> => {
      const response = await apiClient.post<JobResponse>('/ingest/raw', data);
      return response.data;
    },
  });
};

// Ingest File Hook
export const useIngestFile = () => {
  return useMutation({
    mutationFn: async (data: FormData): Promise<JobResponse> => {
      const response = await apiClient.post<JobResponse>('/ingest/file', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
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
      return 3000; // Poll every 3s
    },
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

// Mock List Notes (Since API endpoint was not specified in handoff but required by UI)
export const useNotesList = () => {
  return useQuery({
    queryKey: ['notes'],
    queryFn: async (): Promise<NoteFile[]> => {
      try {
        const response = await apiClient.get<NoteFile[]>('/notes');
        return response.data;
      } catch (error) {
        // Fallback to mock data if endpoint doesn't exist
        console.warn("GET /api/notes might not exist, falling back to mock data");
        return [
          {
            note_id: "mock_1",
            title: "Getting Started with GraphRAG",
            path: "./notes/mock_1.md",
            language: "en",
            status: "active",
            source_type: "article",
            tags: ["graphrag", "intro"],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          {
            note_id: "mock_2",
            title: "Django REST Framework Best Practices",
            path: "./notes/mock_2.md",
            language: "en",
            status: "active",
            source_type: "blog",
            tags: ["django", "api"],
            created_at: new Date(Date.now() - 86400000).toISOString(),
            updated_at: new Date(Date.now() - 86400000).toISOString()
          }
        ];
      }
    },
  });
};
