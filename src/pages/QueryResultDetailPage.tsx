import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ChevronRight, Copy, CheckCircle2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { useQueryResult } from "../hooks/useApi";
import { useToast } from "../hooks/use-toast";
import MarkdownRenderer from "../components/MarkdownRenderer";
import QueryTraceTimeline from "../components/QueryTraceTimeline";


export default function QueryResultDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: result, isLoading, error } = useQueryResult(id);
  const { toast } = useToast();
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = () => {
    if (result?.answer) {
      navigator.clipboard.writeText(result.answer);
      setIsCopied(true);
      toast({
        title: "Copied to clipboard",
        description: "The answer markdown has been copied.",
      });
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const noteLinksMap = useMemo(() => {
    if (!result?.supporting_notes) return undefined;
    const map = new Map<string, string>();
    for (const note of result.supporting_notes) {
      map.set(note.note_id, note.title);
    }
    return map;
  }, [result?.supporting_notes]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="space-y-6">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">
            Query History
          </Link>
        </nav>
        <Card className="border-destructive">
          <CardContent className="pt-6 text-destructive">
            Query result not found.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground transition-colors">
          Query History
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium truncate max-w-[400px]">
          {result.query_text}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-start justify-between">
              <div>
                <CardTitle>Answer</CardTitle>
                <CardDescription className="mt-1">
                  Mode used: <Badge variant="outline">{result.retrieval_mode}</Badge> • Latency: {result.latency_ms}ms
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={handleCopy} className="ml-4 flex-shrink-0">
                {isCopied ? <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> : <Copy className="h-4 w-4 mr-2" />}
                {isCopied ? "Copied" : "Copy"}
              </Button>
            </CardHeader>
            <CardContent className="markdown-content max-w-none break-words [overflow-wrap:anywhere]">
              <MarkdownRenderer noteLinks={noteLinksMap}>
                {result.answer}
              </MarkdownRenderer>
            </CardContent>
          </Card>

          {result.conflicts && result.conflicts.length > 0 && (
            <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
              <CardHeader>
                <CardTitle className="text-amber-700 dark:text-amber-500 text-lg">Conflicts Detected</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-2 text-amber-900 dark:text-amber-200">
                  {result.conflicts.map((conflict, i) => (
                    <li key={i}>
                      {conflict.description}
                      <div className="mt-1 flex flex-wrap gap-1">
                        {conflict.note_ids.map(id => (
                          <Badge key={id} variant="outline" className="border-amber-300">{id}</Badge>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {result.trace_steps && result.trace_steps.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Inference Trace</CardTitle>
                <CardDescription>Step-by-step breakdown of the query pipeline</CardDescription>
              </CardHeader>
              <CardContent>
                <QueryTraceTimeline steps={result.trace_steps} />
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Supporting Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {result.supporting_notes?.map((note, i) => (
                  <li key={i} className="text-sm">
                    <Link
                      to={`/notes/${note.note_id}`}
                      state={{ fromQuery: { id: result.query_id, text: result.query_text } }}
                      className="text-primary hover:underline font-medium block"
                    >
                      {note.title}
                    </Link>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-muted-foreground text-xs">{note.note_id}</span>
                      {note.credibility_score != null && (
                        <span className={`text-xs ${
                          note.credibility_score >= 0.8 ? 'text-green-600 dark:text-green-400' :
                          note.credibility_score >= 0.5 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
                        }`}>
                          {(note.credibility_score * 100).toFixed(0)}% cred
                        </span>
                      )}
                      {note.decay_multiplier != null && note.decay_multiplier < 0.7 && (
                        <span className="text-xs text-muted-foreground">
                          {(note.decay_multiplier * 100).toFixed(0)}% fresh
                        </span>
                      )}
                    </div>
                  </li>
                ))}
                {(!result.supporting_notes || result.supporting_notes.length === 0) && (
                  <p className="text-sm text-muted-foreground">No supporting notes found.</p>
                )}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Provenance</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {result.provenance?.map((prov, i) => (
                  <li key={i} className="text-xs bg-muted p-2 rounded-md font-mono break-all">
                    {prov.chunk_id}
                  </li>
                ))}
                {(!result.provenance || result.provenance.length === 0) && (
                  <p className="text-sm text-muted-foreground">No provenance data.</p>
                )}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
