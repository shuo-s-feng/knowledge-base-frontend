import { useState } from "react";
import { useJobsList } from "../hooks/useApi";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Card, CardContent } from "../components/ui/card";
import { cn } from "../lib/utils";

const STATUS_FILTERS = ["all", "running", "queued", "completed", "failed"] as const;

function statusVariant(status: string) {
  switch (status) {
    case "completed": return "default" as const;
    case "running": return "secondary" as const;
    case "queued": return "outline" as const;
    case "failed": return "destructive" as const;
    default: return "outline" as const;
  }
}

function formatDuration(start?: string | null, end?: string | null) {
  if (!start) return "-";
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : Date.now();
  const sec = Math.round((e - s) / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  return `${min}m ${sec % 60}s`;
}

export default function JobsPage() {
  const [filter, setFilter] = useState<string>("all");
  const { data: jobs, isLoading, error } = useJobsList(filter === "all" ? undefined : filter);

  return (
    <div className="flex flex-col h-full space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
        <p className="text-muted-foreground">Background job status and history.</p>
      </div>

      <div className="flex gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              "px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize",
              filter === s
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-secondary-foreground"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i}>
              <CardContent className="py-4">
                <Skeleton className="h-5 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {error && (
        <div className="text-destructive">Failed to load jobs.</div>
      )}

      {!isLoading && !error && jobs && (
        <div className="space-y-2">
          {jobs.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              No jobs found.
            </div>
          )}

          {/* Table header */}
          {jobs.length > 0 && (
            <div className="grid grid-cols-12 gap-2 px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <div className="col-span-2">Status</div>
              <div className="col-span-2">Type</div>
              <div className="col-span-3">Progress</div>
              <div className="col-span-2">Duration</div>
              <div className="col-span-3">Created</div>
            </div>
          )}

          {jobs.map((job) => (
            <Card key={job.job_id} className={cn(
              "transition-colors",
              job.status === "running" && "border-primary/30",
              job.status === "failed" && "border-destructive/30",
            )}>
              <CardContent className="py-3">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-2">
                    <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
                  </div>
                  <div className="col-span-2 text-sm font-medium">
                    {job.job_type.replace(/_/g, " ")}
                  </div>
                  <div className="col-span-3">
                    {(job.status === "running" || job.status === "queued") && job.progress_pct != null ? (
                      <div className="space-y-1">
                        <div className="w-full bg-secondary rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all"
                            style={{ width: `${job.progress_pct}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {job.progress_step || `${job.progress_pct}%`}
                        </p>
                      </div>
                    ) : job.status === "failed" ? (
                      <p className="text-xs text-destructive truncate" title={job.error || ""}>
                        {job.error || "Unknown error"}
                      </p>
                    ) : (
                      <span className="text-xs text-muted-foreground">-</span>
                    )}
                  </div>
                  <div className="col-span-2 text-sm text-muted-foreground">
                    {formatDuration(job.started_at, job.finished_at)}
                  </div>
                  <div className="col-span-3 text-sm text-muted-foreground">
                    {new Date(job.created_at).toLocaleString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
