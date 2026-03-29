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

export const useNotesList = () => {
  return useQuery({
    queryKey: ['notes'],
    queryFn: async (): Promise<NoteFile[]> => {
      const response = await apiClient.get<NoteFile[]>('/notes');
      return response.data;
    },
  });
};
