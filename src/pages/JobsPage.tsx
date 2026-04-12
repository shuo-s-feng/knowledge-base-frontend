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
  { key: "articles", label: "Article Operations", shortLabel: "Articles", jobTypes: "create_article,update_article,delete_article" },
  { key: "reindex", label: "Re-indexing", shortLabel: "Reindex", jobTypes: "reindex_note" },
  { key: "all", label: "All Jobs", shortLabel: "All", jobTypes: undefined },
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

function JobSubject({ job, className }: { job: IngestionJob; className?: string }) {
  const payload = job.payload;
  if (!payload) return null;

  const articleId = payload.article_id as string | undefined;
  const title = payload.title as string | undefined;
  const noteId = payload.note_id as string | undefined;

  if (job.job_type === "reindex_note" && noteId) {
    return (
      <Link to={`/notes/${noteId}`} className={cn("text-xs text-muted-foreground hover:text-foreground truncate", className)}>
        Note {noteId.slice(0, 8)}...
      </Link>
    );
  }

  if (articleId) {
    const label = title || `Article ${articleId.slice(0, 8)}...`;
    if (job.job_type === "delete_article") {
      return <span className={cn("text-xs text-muted-foreground truncate", className)}>{label}</span>;
    }
    return (
      <Link to={`/articles/${articleId}`} className={cn("text-xs text-muted-foreground hover:text-foreground truncate", className)}>
        {label}
      </Link>
    );
  }

  return null;
}

/* ------------------------------------------------------------------ */
/*  Progress / error display                                           */
/* ------------------------------------------------------------------ */

function JobProgress({ job }: { job: IngestionJob }) {
  if ((job.status === "running" || job.status === "queued") && job.progress_pct != null) {
    return (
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
    );
  }

  if (job.status === "failed") {
    return (
      <p className="text-xs text-destructive truncate" title={job.error || ""}>
        {job.error || "Unknown error"}
      </p>
    );
  }

  return <span className="text-xs text-muted-foreground">-</span>;
}

/* ------------------------------------------------------------------ */
/*  Desktop row (table grid, hidden on mobile)                         */
/* ------------------------------------------------------------------ */

function JobRowDesktop({ job }: { job: IngestionJob }) {
  return (
    <Card className={cn(
      "transition-colors hidden md:block",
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
            <JobProgress job={job} />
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
/*  Mobile card (stacked layout, hidden on desktop)                    */
/* ------------------------------------------------------------------ */

function JobRowMobile({ job }: { job: IngestionJob }) {
  return (
    <Card className={cn(
      "transition-colors md:hidden",
      job.status === "running" && "border-primary/30",
      job.status === "failed" && "border-destructive/30",
    )}>
      <CardContent className="py-3 space-y-2">
        {/* Row 1: type icon + label + status badge + duration */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <JobTypeIcon jobType={job.job_type} />
            <span className="text-sm font-medium">{jobTypeLabel(job.job_type)}</span>
            <Badge variant={statusVariant(job.status)} className="text-[10px] px-1.5 py-0 shrink-0">
              {job.status}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground shrink-0">
            {formatDuration(job.started_at, job.finished_at)}
          </span>
        </div>

        {/* Row 2: subject (full width) */}
        <JobSubject job={job} className="block" />

        {/* Row 3: progress (only for running/failed) */}
        {(job.status === "running" || job.status === "queued" || job.status === "failed") && (
          <JobProgress job={job} />
        )}

        {/* Row 4: timestamp */}
        <div className="text-xs text-muted-foreground">
          {formatTime(job.created_at)}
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
    <div className="flex flex-col h-full space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Jobs</h1>
        <p className="text-sm md:text-base text-muted-foreground">Track article operations and re-indexing jobs.</p>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-4 md:gap-6 border-b overflow-x-auto shrink-0">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setCategory(tab.key)}
            className={cn(
              "pb-2 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap",
              category === tab.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.shortLabel}</span>
          </button>
        ))}
      </div>

      {/* Status filters */}
      <div className="flex gap-2 overflow-x-auto pb-1 shrink-0">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize whitespace-nowrap shrink-0",
              statusFilter === s
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground border border-border hover:text-foreground"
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

          {/* Desktop table header */}
          {jobs.length > 0 && (
            <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <div className="col-span-3">Type / Status</div>
              <div className="col-span-3">Subject</div>
              <div className="col-span-3">Progress</div>
              <div className="col-span-1 text-right">Duration</div>
              <div className="col-span-2 text-right">Time</div>
            </div>
          )}

          {jobs.map((job) => (
            <div key={job.job_id}>
              <JobRowDesktop job={job} />
              <JobRowMobile job={job} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
