import type { TraceStep } from "../types";
import { Badge } from "./ui/badge";

const STEP_LABELS: Record<string, string> = {
  routing: "Route Selection",
  semantic_search: "Semantic Search",
  graph_expansion: "Graph Expansion",
  decay_scoring: "Decay Scoring",
  credibility_scoring: "Credibility Scoring",
  composition: "Answer Composition",
};

function StepDetail({ step }: { step: TraceStep }) {
  const { data } = step;
  if (!data || Object.keys(data).length === 0) return null;

  switch (step.step) {
    case "routing":
      return (
        <div className="space-y-1 text-sm">
          <div><span className="text-muted-foreground">Mode:</span> <Badge variant="outline">{data.mode}</Badge></div>
          <div><span className="text-muted-foreground">Method:</span> {data.method}</div>
          {data.reason && <div><span className="text-muted-foreground">Reason:</span> {data.reason}</div>}
          {data.matched_keywords?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              <span className="text-muted-foreground">Keywords:</span>
              {data.matched_keywords.map((kw: string, i: number) => (
                <Badge key={i} variant="secondary" className="text-xs">{kw}</Badge>
              ))}
            </div>
          )}
        </div>
      );

    case "semantic_search":
      return (
        <div className="space-y-1 text-sm">
          {data.retriever_used && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Retriever:</span>
              <Badge
                variant={data.retriever_used === "keyword_fallback" ? "destructive" : "outline"}
                className="text-xs"
              >
                {data.retriever_used === "keyword_fallback" ? "Keyword Fallback" : data.retriever_used === "semantic" ? "Semantic" : data.retriever_used}
              </Badge>
              {data.semantic_available === false && (
                <span className="text-xs text-destructive">(Qdrant unavailable)</span>
              )}
            </div>
          )}
          {data.fallback_reason && (
            <div className="text-xs text-destructive">{data.fallback_reason}</div>
          )}
          <div><span className="text-muted-foreground">Chunks found:</span> {data.hit_count}</div>
          <div><span className="text-muted-foreground">Notes matched:</span> {data.note_count}</div>
          {data.top_scores?.length > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">Top scores:</span>
              {data.top_scores.map((s: number, i: number) => (
                <Badge key={i} variant="outline" className="text-xs font-mono">{s.toFixed(4)}</Badge>
              ))}
            </div>
          )}
        </div>
      );

    case "graph_expansion":
      if (data.error) return <div className="text-sm text-destructive">Error: {data.error}</div>;
      return (
        <div className="space-y-1 text-sm">
          {data.seed_entities?.length > 0 && (
            <div>
              <span className="text-muted-foreground">Entities found:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {data.seed_entities.map((e: { name: string; entity_type: string }, i: number) => (
                  <Badge key={i} variant="secondary" className="text-xs">
                    {e.name} <span className="text-muted-foreground ml-1">({e.entity_type})</span>
                  </Badge>
                ))}
              </div>
            </div>
          )}
          <div><span className="text-muted-foreground">Related chunks:</span> {data.related_chunk_count}</div>
          {data.related_note_ids?.length > 0 && (
            <div>
              <span className="text-muted-foreground">Related notes:</span>{" "}
              <span className="font-mono text-xs">{data.related_note_ids.join(", ")}</span>
            </div>
          )}
        </div>
      );

    case "decay_scoring":
    case "credibility_scoring": {
      if (data.error) return <div className="text-sm text-destructive">Error: {data.error}</div>;
      const multipliers = data.multipliers || {};
      const entries = Object.entries(multipliers);
      if (entries.length === 0) return <div className="text-sm text-muted-foreground">No adjustments applied.</div>;
      return (
        <div className="space-y-1 text-sm">
          {step.step === "decay_scoring" && data.notes_decayed != null && (
            <div><span className="text-muted-foreground">Notes decayed:</span> {data.notes_decayed} of {entries.length}</div>
          )}
          <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 max-w-sm">
            {entries.map(([noteId, mult]) => (
              <div key={noteId} className="contents">
                <span className="font-mono text-xs truncate">{noteId}</span>
                <span className={`text-xs font-mono ${
                  (mult as number) >= 0.9 ? "text-green-600 dark:text-green-400" :
                  (mult as number) >= 0.5 ? "text-yellow-600 dark:text-yellow-400" :
                  "text-red-600 dark:text-red-400"
                }`}>
                  {(mult as number).toFixed(4)}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "composition":
      return (
        <div className="space-y-1 text-sm">
          <div><span className="text-muted-foreground">Chunks sent:</span> {data.chunk_count}</div>
          <div><span className="text-muted-foreground">Context size:</span> {data.context_chars?.toLocaleString()} chars</div>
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

export default function QueryTraceTimeline({ steps }: { steps: TraceStep[] }) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="relative pl-6 space-y-0">
      {/* Vertical timeline line */}
      <div className="absolute left-[9px] top-2 bottom-2 w-px bg-border" />

      {steps.map((step, i) => (
        <details key={i} className="group relative">
          {/* Timeline dot */}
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
  );
}
