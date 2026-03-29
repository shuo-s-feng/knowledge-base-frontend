import { useState } from "react";
import { Search, Trash2, Copy, CheckCircle2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { useQueryKB, useQueryResults, useDeleteQueryResult } from "../hooks/useApi";
import { useToast } from "../hooks/use-toast";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { QueryResultItem, QueryResponse } from "../types";

export default function QueryPage() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"auto" | "semantic" | "semantic_plus_graph" | "cypher" | "hybrid">("auto");
  const [activeResult, setActiveResult] = useState<QueryResultItem | QueryResponse | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  
  const { toast } = useToast();

  const { mutate: executeQuery, isPending, error } = useQueryKB();
  const { data: history, isLoading: isHistoryLoading } = useQueryResults();
  const { mutate: deleteQuery } = useDeleteQueryResult();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    executeQuery({ query, mode }, {
      onSuccess: (data) => {
        setActiveResult(data);
      }
    });
  };

  const handleSelectHistory = (item: QueryResultItem) => {
    setActiveResult(item);
    setQuery(item.query_text);
  };

  const handleDeleteHistory = (e: React.MouseEvent, queryId: string) => {
    e.stopPropagation();
    deleteQuery(queryId);
    if (activeResult && (activeResult as any).query_id === queryId) {
      setActiveResult(null);
      setQuery("");
    }
  };

  const handleCopy = () => {
    if (activeResult?.answer) {
      navigator.clipboard.writeText(activeResult.answer);
      setIsCopied(true);
      toast({
        title: "Copied to clipboard",
        description: "The answer markdown has been copied.",
      });
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-6">
      <div className="hidden h-full min-h-0 flex-col overflow-hidden border-r border-border pr-4 lg:flex">
        <h2 className="text-lg font-semibold mb-4">Query History</h2>
        <div className="flex-1 overflow-y-auto space-y-2 pr-2">
          {isHistoryLoading ? (
            <p className="text-sm text-muted-foreground">Loading history...</p>
          ) : history?.length === 0 ? (
            <p className="text-sm text-muted-foreground">No past queries.</p>
          ) : (
            history?.map((item) => (
              <div
                key={item.query_id}
                onClick={() => handleSelectHistory(item)}
                className={`p-3 rounded-md border cursor-pointer group transition-colors flex justify-between items-start ${
                  activeResult && (activeResult as any).query_id === item.query_id
                    ? "bg-secondary border-primary"
                    : "bg-card hover:bg-secondary border-border"
                }`}
              >
                <div className="flex-1 overflow-hidden pr-2">
                  <p className="text-sm font-medium truncate">{item.query_text}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10 -mt-1 -mr-1 shrink-0"
                  onClick={(e) => handleDeleteHistory(e, item.query_id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="min-w-0 space-y-6 pb-12">
        <div className="flex flex-col space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Query Knowledge Base</h1>
          <p className="text-muted-foreground">Ask questions and get answers synthesized from your notes.</p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col gap-2 xl:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask anything..."
              className="pl-10 h-12 text-lg"
            />
          </div>
          <Select value={mode} onValueChange={(val: any) => setMode(val)}>
            <SelectTrigger className="h-12 w-full xl:w-[180px]">
              <SelectValue placeholder="Retrieval Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto (Default)</SelectItem>
              <SelectItem value="semantic">Semantic</SelectItem>
              <SelectItem value="semantic_plus_graph">Semantic + Graph</SelectItem>
              <SelectItem value="hybrid">Hybrid</SelectItem>
              <SelectItem value="cypher">Cypher (Graph)</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit" className="h-12 px-8 xl:w-auto" disabled={isPending}>
            {isPending ? "Searching..." : "Search"}
          </Button>
        </form>

        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6 text-destructive">
              An error occurred: {(error as any).message || "Unknown error"}
            </CardContent>
          </Card>
        )}

        {activeResult && (
          <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-6">
              <Card>
                <CardHeader className="pb-3 flex flex-row items-start justify-between">
                  <div>
                    <CardTitle>Answer</CardTitle>
                    <CardDescription className="mt-1">
                      Mode used: <Badge variant="outline">{(activeResult as any).mode_used || (activeResult as any).retrieval_mode}</Badge> • Latency: {activeResult.latency_ms}ms
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleCopy} className="ml-4 flex-shrink-0">
                    {isCopied ? <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> : <Copy className="h-4 w-4 mr-2" />}
                    {isCopied ? "Copied" : "Copy"}
                  </Button>
                </CardHeader>
                <CardContent className="markdown-content prose dark:prose-invert max-w-none break-words [overflow-wrap:anywhere]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {activeResult.answer}
                  </ReactMarkdown>
                </CardContent>
              </Card>

              {activeResult.conflicts && activeResult.conflicts.length > 0 && (
                <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
                  <CardHeader>
                    <CardTitle className="text-amber-700 dark:text-amber-500 text-lg">Conflicts Detected</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc pl-5 space-y-2 text-amber-900 dark:text-amber-200">
                      {activeResult.conflicts.map((conflict, i) => (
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
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Supporting Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {activeResult.supporting_notes?.map((note, i) => (
                      <li key={i} className="text-sm">
                        <a href={`/notes/${note.note_id}`} className="text-primary hover:underline font-medium block">
                          {note.title}
                        </a>
                        <span className="text-muted-foreground text-xs">{note.note_id}</span>
                      </li>
                    ))}
                    {(!activeResult.supporting_notes || activeResult.supporting_notes.length === 0) && (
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
                    {activeResult.provenance?.map((prov, i) => (
                      <li key={i} className="text-xs bg-muted p-2 rounded-md font-mono break-all">
                        {prov.chunk_id}
                      </li>
                    ))}
                    {(!activeResult.provenance || activeResult.provenance.length === 0) && (
                      <p className="text-sm text-muted-foreground">No provenance data.</p>
                    )}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
