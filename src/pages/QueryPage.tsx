import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { useQueryKB } from "../hooks/useApi";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function QueryPage() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"auto" | "semantic" | "semantic_plus_graph" | "cypher" | "hybrid">("auto");
  
  const { mutate, data: response, isPending, error } = useQueryKB();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    mutate({ query, mode });
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Query Knowledge Base</h1>
        <p className="text-muted-foreground">Ask questions and get answers synthesized from your notes.</p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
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
          <SelectTrigger className="w-[180px] h-12">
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
        <Button type="submit" className="h-12 px-8" disabled={isPending}>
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

      {response && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-12">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Answer</CardTitle>
                <CardDescription>
                  Mode used: <Badge variant="outline">{response.mode_used}</Badge> • Latency: {response.latency_ms}ms
                </CardDescription>
              </CardHeader>
              <CardContent className="markdown-content prose dark:prose-invert max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {response.answer}
                </ReactMarkdown>
              </CardContent>
            </Card>

            {response.conflicts && response.conflicts.length > 0 && (
              <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
                <CardHeader>
                  <CardTitle className="text-amber-700 dark:text-amber-500 text-lg">Conflicts Detected</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc pl-5 space-y-2 text-amber-900 dark:text-amber-200">
                    {response.conflicts.map((conflict, i) => (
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
                  {response.supporting_notes?.map((note, i) => (
                    <li key={i} className="text-sm">
                      <a href={`/notes/${note.note_id}`} className="text-primary hover:underline font-medium block">
                        {note.title}
                      </a>
                      <span className="text-muted-foreground text-xs">{note.note_id}</span>
                    </li>
                  ))}
                  {(!response.supporting_notes || response.supporting_notes.length === 0) && (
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
                  {response.provenance?.map((prov, i) => (
                    <li key={i} className="text-xs bg-muted p-2 rounded-md font-mono">
                      {prov.chunk_id}
                    </li>
                  ))}
                  {(!response.provenance || response.provenance.length === 0) && (
                    <p className="text-sm text-muted-foreground">No provenance data.</p>
                  )}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
