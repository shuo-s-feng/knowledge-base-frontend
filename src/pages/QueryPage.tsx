import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Trash2, Check, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { useQueryKB, useJobPolling, useQueryResults, useDeleteQueryResult } from "../hooks/useApi";
import { useQueryClient } from "@tanstack/react-query";
import JobProgressBanner from "../components/JobProgressBanner";

export default function QueryPage() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"auto" | "semantic" | "semantic_plus_graph" | "cypher" | "hybrid">("auto");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { mutate: executeQuery, isPending } = useQueryKB();
  const { data: jobStatus } = useJobPolling(activeJobId);
  const { data: history, isLoading: isHistoryLoading } = useQueryResults();
  const { mutate: deleteQuery } = useDeleteQueryResult();

  const jobInProgress = !!activeJobId && jobStatus?.status !== "completed" && jobStatus?.status !== "failed";

  useEffect(() => {
    if (!activeJobId || !jobStatus) return;
    if (jobStatus.status === "completed" && jobStatus.result) {
      const queryId = jobStatus.result.query_id;
      setActiveJobId(null);
      setQueryError(null);
      queryClient.invalidateQueries({ queryKey: ["query-results"] });
      if (queryId) {
        navigate(`/query/${queryId}`);
      }
    } else if (jobStatus.status === "failed") {
      setQueryError(jobStatus.error || "Query failed");
      setActiveJobId(null);
    }
  }, [activeJobId, jobStatus, queryClient, navigate]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setQueryError(null);
    executeQuery({ query, mode }, {
      onSuccess: (data) => {
        setActiveJobId(data.job_id);
      },
      onError: (err) => {
        setQueryError((err as any).message || "Failed to start query");
      },
    });
  };

  const handleDeleteHistory = (e: React.MouseEvent, queryId: string) => {
    e.stopPropagation();
    deleteQuery(queryId);
    setPendingDeleteId(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pt-8 pb-12">
      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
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
          <SelectTrigger className="h-12 w-full sm:w-[180px]">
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
        <Button type="submit" className="h-12 px-8 sm:w-auto" disabled={isPending || jobInProgress}>
          {isPending || jobInProgress ? "Searching..." : "Search"}
        </Button>
      </form>

      {jobInProgress && (
        <JobProgressBanner
          jobStatus={jobStatus}
          title="Querying knowledge base"
          showLogs
        />
      )}

      {queryError && (
        <Card className="border-destructive">
          <CardContent className="pt-6 text-destructive">
            An error occurred: {queryError}
          </CardContent>
        </Card>
      )}

      {!isHistoryLoading && history && history.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-muted-foreground">Recent Queries</h2>
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.query_id}
                onClick={() => navigate(`/query/${item.query_id}`)}
                className="p-4 rounded-xl border cursor-pointer group transition-all duration-200 flex justify-between items-start bg-card hover:bg-secondary border-border hover:shadow-sm"
              >
                <div className="flex-1 min-w-0 pr-3">
                  <p className="font-medium">{item.query_text}</p>
                  {item.summary && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{item.summary}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-[10px] h-5">{item.retrieval_mode}</Badge>
                    <span className="text-xs text-muted-foreground">{item.latency_ms}ms</span>
                    <span className="text-xs text-muted-foreground">{item.result_count} results</span>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 transition-opacity text-destructive hover:bg-destructive/10 shrink-0 ${
                    pendingDeleteId === item.query_id ? "hidden" : "opacity-0 group-hover:opacity-100"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPendingDeleteId(item.query_id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                {pendingDeleteId === item.query_id && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => handleDeleteHistory(e, item.query_id)}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingDeleteId(null);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
