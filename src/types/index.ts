export interface NoteFile {
  note_id: string;
  path: string;
  title: string;
  language: string;
  status: 'active' | 'superseded' | 'draft' | 'archived';
  source_type: string;
  source_uri?: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  indexed_at?: string;
  body?: string; // Included when fetching a single note
}

export interface IngestionJob {
  job_id: string;
  job_type: 'ingest_raw' | 'reindex_note' | 'rebuild_graph' | 'rebuild_vectors';
  status: 'queued' | 'running' | 'completed' | 'failed';
  error?: string | null;
  created_at: string;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface QueryRequest {
  query: string;
  mode?: 'auto' | 'semantic' | 'semantic_plus_graph' | 'cypher' | 'hybrid';
  top_k?: number;
}

export interface QueryResponse {
  query_id: string;
  mode_used: string;
  summary: string;
  answer: string;
  supporting_notes: { note_id: string; title: string }[];
  provenance: { note_id: string; chunk_id: string }[];
  conflicts: { description: string; note_ids: string[] }[];
  latency_ms: number;
}

export interface QueryResultItem {
  query_id: string;
  query_text: string;
  retrieval_mode: string;
  answer: string;
  summary: string;
  supporting_notes: { note_id: string; title: string }[];
  provenance: { note_id: string; chunk_id: string }[];
  conflicts: { description: string; note_ids: string[] }[];
  latency_ms: number;
  result_count: number;
  top_k: number;
  created_at: string;
}

export interface IngestRawRequest {
  text: string;
  title?: string;
  source_uri?: string;
  source_type?: string;
}

export interface JobResponse {
  job_id: string;
  status: string;
}