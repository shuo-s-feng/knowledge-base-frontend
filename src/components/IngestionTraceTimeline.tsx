import type { GraphTrace, TraceStep } from "../types";
import { Badge } from "./ui/badge";

const STEP_LABELS: Record<string, string> = {
  graph_upsert_note: "Upsert Note Node",
  graph_upsert_chunks: "Upsert Chunks",
  graph_link_sources: "Link Sources",
  graph_entity_extraction: "Entity Extraction",
  graph_skipped: "Graph Skipped",
};

const ENTITY_TYPE_COLORS: Record<string, string> = {
  person: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  organization: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  technology: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  concept: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  event: "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300",
  location: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  product: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
};

function StepDetail({ step }: { step: TraceStep }) {
  const { data } = step;
  if (!data || Object.keys(data).length === 0) return null;

  switch (step.step) {
    case "graph_upsert_note":
      return (
        <div className="space-y-1 text-sm">
          <div><span className="text-muted-foreground">Note ID:</span> <span className="font-mono text-xs">{data.note_id}</span></div>
          <div><span className="text-muted-foreground">Title:</span> {data.title}</div>
        </div>
      );

    case "graph_upsert_chunks":
      return (
        <div className="space-y-1 text-sm">
          <div><span className="text-muted-foreground">Chunks created:</span> {data.chunk_count}</div>
          {data.chunk_ids?.length > 0 && (
            <div>
              <span className="text-muted-foreground">IDs:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {data.chunk_ids.map((id: string, i: number) => (
                  <span key={i} className="font-mono text-[10px] bg-muted px-1.5 py-0.5 rounded">{id}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      );

    case "graph_link_sources":
      return (
        <div className="space-y-1 text-sm">
          <div><span className="text-muted-foreground">Sources linked:</span> {data.source_count}</div>
          {data.source_ids?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {data.source_ids.map((id: string, i: number) => (
                <span key={i} className="font-mono text-[10px] bg-muted px-1.5 py-0.5 rounded">{id}</span>
              ))}
            </div>
          )}
        </div>
      );

    case "graph_entity_extraction":
      if (data.skipped) {
        return (
          <div className="text-sm text-amber-600 dark:text-amber-400">
            Skipped: {data.reason || "unknown"}
          </div>
        );
      }
      return (
        <div className="space-y-2 text-sm">
          <div className="flex gap-4">
            <div><span className="text-muted-foreground">Entities:</span> {data.entity_count}</div>
            <div><span className="text-muted-foreground">Relations:</span> {data.relation_count}</div>
            <div><span className="text-muted-foreground">Topics:</span> {data.topic_count}</div>
            <div><span className="text-muted-foreground">Chunks processed:</span> {data.chunks_processed}</div>
          </div>
          {data.entities?.length > 0 && (
            <div>
              <div className="text-muted-foreground mb-1">Entities:</div>
              <div className="flex flex-wrap gap-1">
                {data.entities.map((e: { name: string; type: string }, i: number) => (
                  <span key={i} className={`text-xs px-1.5 py-0.5 rounded ${ENTITY_TYPE_COLORS[e.type] || "bg-muted text-foreground"}`}>
                    {e.name} <span className="opacity-60">({e.type})</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {data.relations?.length > 0 && (
            <div>
              <div className="text-muted-foreground mb-1">Relations:</div>
              <div className="space-y-0.5">
                {data.relations.map((r: { source: string; target: string; type: string }, i: number) => (
                  <div key={i} className="text-xs font-mono">
                    {r.source} <span className="text-muted-foreground mx-1">&rarr;</span> {r.target}
                    <Badge variant="outline" className="text-[10px] ml-1.5 h-4">{r.type}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );

    case "graph_skipped":
      return (
        <div className="text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 p-2 rounded">
          Neo4j unavailable &mdash; graph indexing was skipped.
          {data.neo4j_uri && <span className="block text-xs text-muted-foreground mt-0.5">URI: {data.neo4j_uri}</span>}
        </div>
      );

    default:
      return (
        <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-40">
          {JSON.stringify(data, null, 2)}
        </pre>
      );
  }
}

function NoteTimeline({ noteId, steps }: { noteId: string; steps: TraceStep[] }) {
  return (
    <details className="group/note">
      <summary className="flex items-center gap-2 py-1.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-muted/50 rounded px-2 -mx-2">
        <span className="font-mono text-xs text-muted-foreground">{noteId}</span>
        <Badge variant="outline" className="text-[10px] h-4 ml-auto">
          {steps.reduce((sum, s) => sum + s.duration_ms, 0)}ms
        </Badge>
        <svg className="h-3.5 w-3.5 text-muted-foreground transition-transform group-open/note:rotate-90 shrink-0" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
        </svg>
      </summary>
      <div className="pl-4 pb-2 pt-1">
        <div className="relative pl-6 space-y-0">
          <div className="absolute left-[9px] top-2 bottom-2 w-px bg-border" />
          {steps.map((step, i) => (
            <details key={i} className="group relative">
              <div className="absolute left-[-15px] top-[13px] h-2.5 w-2.5 rounded-full border-2 border-primary bg-background group-open:bg-primary transition-colors" />
              <summary className="flex items-center gap-2 py-2 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-muted/50 rounded px-2 -mx-2">
                <span className="font-medium text-sm">
                  {STEP_LABELS[step.step] || step.step}
                </span>
                <Badge variant="outline" className="text-xs font-mono ml-auto">
                  {step.duration_ms}ms
                </Badge>
                <svg className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-90 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                </svg>
              </summary>
              <div className="pb-3 pt-1 pl-2">
                <StepDetail step={step} />
              </div>
            </details>
          ))}
        </div>
      </div>
    </details>
  );
}

export default function IngestionTraceTimeline({ graphTrace }: { graphTrace: GraphTrace }) {
  if (!graphTrace) return null;

  const { summary, entities, topics, per_note } = graphTrace;

  return (
    <div className="space-y-4">
      {/* Summary stats */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary" className="gap-1">
          <span className="text-muted-foreground">Notes:</span> {summary.notes_indexed}
        </Badge>
        <Badge variant="secondary" className="gap-1">
          <span className="text-muted-foreground">Chunks:</span> {summary.chunks_indexed}
        </Badge>
        <Badge variant="secondary" className="gap-1">
          <span className="text-muted-foreground">Entities:</span> {summary.entities_extracted}
        </Badge>
        <Badge variant="secondary" className="gap-1">
          <span className="text-muted-foreground">Relations:</span> {summary.relations_created}
        </Badge>
        <Badge variant="secondary" className="gap-1">
          <span className="text-muted-foreground">Topics:</span> {summary.topics_linked}
        </Badge>
        <Badge variant="outline" className="gap-1 font-mono">
          {summary.total_graph_ms}ms
        </Badge>
      </div>

      {/* Extracted entities overview */}
      {entities.length > 0 && (
        <div>
          <div className="text-xs text-muted-foreground mb-1.5">Entities across all notes:</div>
          <div className="flex flex-wrap gap-1">
            {entities.map((e, i) => (
              <span key={i} className={`text-xs px-1.5 py-0.5 rounded ${ENTITY_TYPE_COLORS[e.type] || "bg-muted text-foreground"}`}>
                {e.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Topics overview */}
      {topics.length > 0 && (
        <div>
          <div className="text-xs text-muted-foreground mb-1.5">Topics:</div>
          <div className="flex flex-wrap gap-1">
            {topics.map((t, i) => (
              <Badge key={i} variant="outline" className="text-xs">{t}</Badge>
            ))}
          </div>
        </div>
      )}

      {/* Per-note timelines */}
      {per_note.length > 0 && (
        <div>
          <div className="text-xs text-muted-foreground mb-1.5">Per-note graph operations:</div>
          <div className="space-y-0.5">
            {per_note.map((nt) => (
              <NoteTimeline key={nt.note_id} noteId={nt.note_id} steps={nt.steps} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
