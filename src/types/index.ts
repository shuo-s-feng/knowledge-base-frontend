export interface NoteFile {
  note_id: string;
  path: string;
  title: string;
  language: string;
  status: 'active' | 'superseded' | 'draft' | 'archived';
  source_type: string;
  source_uri?: string;
  tags: string[];
  article_count?: number;
  article_ids?: string[];
  created_at: string;
  updated_at: string;
  indexed_at?: string;
  body?: string; // Included when fetching a single note
  last_accessed_at?: string | null;
  access_count?: number;
  needs_review?: boolean;
  decay_multiplier?: number | null;
  credibility_score?: number | null;
}

export interface UpdateNoteRequest {
  title?: string;
  body?: string;
  tags?: string[];
  status?: string;
  source_type?: string;
  source_uri?: string;
}

export interface Article {
  article_id: string;
  title: string;
  raw_text?: string;
  language: string;
  status: string;
  source_type: string;
  source_uri?: string;
  tags: string[];
  note_count: number;
  notes?: NoteFile[];
  created_at: string;
  updated_at: string;
}

export interface CreateArticleRequest {
  text: string;
  title?: string;
  source_uri?: string;
  source_type?: string;
}

export interface UpdateArticleRequest {
  title?: string;
  raw_text?: string;
  tags?: string[];
  source_type?: string;
  source_uri?: string;
}

export interface IngestionJob {
  job_id: string;
  job_type: 'create_article' | 'update_article' | 'delete_article' | 'reindex_note' | 'rebuild_graph' | 'rebuild_vectors' | 'query';
  status: 'queued' | 'running' | 'completed' | 'failed';
  error?: string | null;
  payload?: Record<string, any>;
  result?: any;
  progress_pct?: number;
  progress_step?: string;
  created_at: string;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface QueryRequest {
  query: string;
  mode?: 'auto' | 'semantic' | 'semantic_plus_graph' | 'cypher' | 'hybrid';
  top_k?: number;
}

export interface ImageResult {
  image_id: string;
  url: string;
  caption: string;
  score: number;
}

export interface TraceStep {
  step: string;
  started_at_ms: number;
  duration_ms: number;
  data: Record<string, any>;
}

export interface QueryResponse {
  query_id: string;
  mode_used: string;
  summary: string;
  answer: string;
  supporting_notes: { note_id: string; title: string; credibility_score?: number | null; decay_multiplier?: number | null }[];
  provenance: { note_id: string; chunk_id: string }[];
  conflicts: { description: string; note_ids: string[] }[];
  image_results: ImageResult[];
  latency_ms: number;
}

export interface QueryResultItem {
  query_id: string;
  query_text: string;
  retrieval_mode: string;
  answer: string;
  summary: string;
  supporting_notes: { note_id: string; title: string; credibility_score?: number | null; decay_multiplier?: number | null }[];
  provenance: { note_id: string; chunk_id: string }[];
  conflicts: { description: string; note_ids: string[] }[];
  trace_steps?: TraceStep[];
  latency_ms: number;
  result_count: number;
  top_k: number;
  created_at: string;
}

export interface JobResponse {
  job_id: string;
  status: string;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  level: 'DEBUG' | 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  logger: string;
  message: string;
}

export interface LogsResponse {
  entries: LogEntry[];
  cursor: number;
  has_more: boolean;
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'note' | 'article' | 'entity' | 'topic';
}

export interface GraphLink {
  source: string;
  target: string;
  type: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// -- Graph trace types (ingestion observability) --

export interface GraphTraceSummary {
  notes_indexed: number;
  chunks_indexed: number;
  entities_extracted: number;
  relations_created: number;
  topics_linked: number;
  sources_linked: number;
  total_graph_ms: number;
}

export interface NoteGraphTrace {
  note_id: string;
  steps: TraceStep[];
}

export interface GraphTrace {
  summary: GraphTraceSummary;
  entities: { name: string; type: string }[];
  topics: string[];
  per_note: NoteGraphTrace[];
}