import { useState } from "react";
import { Link } from "react-router-dom";
import { useJobsList } from "../hooks/useApi";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Card, CardContent } from "../components/ui/card";
import { cn } from "../lib/utils";
import type { IngestionJob } from "../types";
import {
  FilePlus,
  Pencil,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  FileText,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const CATEGORY_TABS = [
  { key: "articles", label: "Article Operations", jobTypes: "create_article,update_article,delete_article" },
  { key: "reindex", label: "Re-indexing", jobTypes: "reindex_note" },
  { key: "all", label: "All Jobs", jobTypes: undefined },
] as const;

const STATUS_FILTERS = ["all", "running", "queued", "completed", "failed"] as const;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function statusVariant(status: string) {
  switch (status) {
    case "completed": return "default" as const;
    case "running": return "secondary" as const;
    case "queued": return "outline" as const;
    case "failed": return "destructive" as const;
    default: return "outline" as const;
  }
}

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "completed": return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    case "failed": return <XCircle className="h-4 w-4 text-destructive" />;
    case "running": return <Loader2 className="h-4 w-4 text-primary animate-spin" />;
    case "queued": return <Clock className="h-4 w-4 text-muted-foreground" />;
    default: return null;
  }
}

function JobTypeIcon({ jobType }: { jobType: string }) {
  switch (jobType) {
    case "create_article": return <FilePlus className="h-4 w-4 text-green-600" />;
    case "update_article": return <Pencil className="h-4 w-4 text-blue-600" />;
    case "delete_article": return <Trash2 className="h-4 w-4 text-red-600" />;
    case "reindex_note": return <RefreshCw className="h-4 w-4 text-amber-600" />;
    default: return <FileText className="h-4 w-4 text-muted-foreground" />;
  }
}

function jobTypeLabel(jobType: string) {
  switch (jobType) {
    case "create_article": return "Create";
    case "update_article": return "Update";
    case "delete_article": return "Delete";
    case "reindex_note": return "Reindex";
    default: return jobType.replace(/_/g, " ");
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

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return d.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

/* ------------------------------------------------------------------ */
/*  Subject line — shows what article/note the job acted on            */
/* ------------------------------------------------------------------ */

function JobSubject({ job }: { job: IngestionJob }) {
  const payload = job.payload;
  if (!payload) return null;

  const articleId = payload.article_id as string | undefined;
  const title = payload.title as string | undefined;
  const noteId = payload.note_id as string | undefined;

  if (job.job_type === "reindex_note" && noteId) {
    return (
      <Link to={`/notes/${noteId}`} className="text-xs text-muted-foreground hover:text-foreground truncate">
        Note {noteId.slice(0, 8)}...
      </Link>
    );
  }

  if (articleId) {
    const label = title || `Article ${articleId.slice(0, 8)}...`;
    if (job.job_type === "delete_article") {
      return <span className="text-xs text-muted-foreground truncate">{label}</span>;
    }
    return (
      <Link to={`/articles/${articleId}`} className="text-xs text-muted-foreground hover:text-foreground truncate">
        {label}
      </Link>
    );
  }

  return null;
}

/* ------------------------------------------------------------------ */
/*  Job row                                                            */
/* ------------------------------------------------------------------ */

function JobRow({ job }: { job: IngestionJob }) {
  return (
    <Card className={cn(
      "transition-colors",
      job.status === "running" && "border-primary/30",
      job.status === "failed" && "border-destructive/30",
    )}>
      <CardContent className="py-3">
        <div className="grid grid-cols-12 gap-2 items-center">
          {/* Status + type */}
          <div className="col-span-3 flex items-center gap-2">
            <StatusIcon status={job.status} />
            <JobTypeIcon jobType={job.job_type} />
            <span className="text-sm font-medium">{jobTypeLabel(job.job_type)}</span>
            <Badge variant={statusVariant(job.status)} className="text-[10px] px-1.5 py-0">
              {job.status}
            </Badge>
          </div>

          {/* Subject */}
          <div className="col-span-3 min-w-0">
            <JobSubject job={job} />
          </div>

          {/* Progress / error */}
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

          {/* Duration */}
          <div className="col-span-1 text-sm text-muted-foreground text-right">
            {formatDuration(job.started_at, job.finished_at)}
          </div>

          {/* Time */}
          <div className="col-span-2 text-sm text-muted-foreground text-right">
            {formatTime(job.created_at)}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function JobsPage() {
  const [category, setCategory] = useState<string>("articles");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const activeTab = CATEGORY_TABS.find((t) => t.key === category) ?? CATEGORY_TABS[0];
  const { data: jobs, isLoading, error } = useJobsList(
    statusFilter === "all" ? undefined : statusFilter,
    activeTab.jobTypes,
  );

  return (
    <div className="flex flex-col h-full space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
        <p className="text-muted-foreground">Track article operations and re-indexing jobs.</p>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-6 border-b">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setCategory(tab.key)}
            className={cn(
              "pb-2 text-sm font-medium transition-colors border-b-2 -mb-px",
              category === tab.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Status filters */}
      <div className="flex gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize",
              statusFilter === s
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-secondary-foreground"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Loading */}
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

      {/* Error */}
      {error && (
        <div className="text-destructive">Failed to load jobs.</div>
      )}

      {/* Job list */}
      {!isLoading && !error && jobs && (
        <div className="space-y-2">
          {jobs.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              No jobs found.
            </div>
          )}

          {jobs.length > 0 && (
            <div className="grid grid-cols-12 gap-2 px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <div className="col-span-3">Type / Status</div>
              <div className="col-span-3">Subject</div>
              <div className="col-span-3">Progress</div>
              <div className="col-span-1 text-right">Duration</div>
              <div className="col-span-2 text-right">Time</div>
            </div>
          )}

          {jobs.map((job) => (
            <JobRow key={job.job_id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
