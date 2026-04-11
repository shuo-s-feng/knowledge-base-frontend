import type { IngestionJob } from "../types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Progress } from "./ui/progress";
import { Button } from "./ui/button";
import LogViewer from "./LogViewer";

interface JobProgressBannerProps {
  jobStatus: IngestionJob | undefined;
  title?: string;
  variant?: "primary" | "destructive";
  onDismiss?: () => void;
  showConflict?: boolean;
  showLogs?: boolean;
}

function getProgressValue(jobStatus: IngestionJob | undefined): number {
  if (!jobStatus) return 0;
  if (jobStatus.status === "completed") return 100;
  if (jobStatus.status === "failed") return 100;
  // Use real progress from backend if available
  if (jobStatus.progress_pct != null && jobStatus.progress_pct > 0) {
    return jobStatus.progress_pct;
  }
  // Fallback for jobs without progress tracking
  if (jobStatus.status === "queued") return 5;
  if (jobStatus.status === "running") return 15;
  return 0;
}

function getStepLabel(jobStatus: IngestionJob | undefined): string {
  if (!jobStatus) return "Loading...";
  // Use real step label from backend if available
  if (jobStatus.progress_step) return jobStatus.progress_step;
  // Fallback to raw status
  return jobStatus.status.charAt(0).toUpperCase() + jobStatus.status.slice(1);
}

export default function JobProgressBanner({
  jobStatus,
  title,
  variant = "primary",
  onDismiss,
  showConflict = false,
  showLogs = false,
}: JobProgressBannerProps) {
  const isPrimary = variant === "primary";
  const borderClass = isPrimary ? "border-primary/50 bg-primary/5" : "border-destructive/50 bg-destructive/5";
  const progressValue = getProgressValue(jobStatus);
  const stepLabel = getStepLabel(jobStatus);

  const isTerminal = jobStatus?.status === "completed" || jobStatus?.status === "failed";

  return (
    <Card className={borderClass}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">{title || "Job in progress"}</CardTitle>
        <CardDescription>
          <span className="font-semibold">{stepLabel}</span>
          {jobStatus?.progress_pct != null && jobStatus.status === "running" && (
            <span className="text-muted-foreground ml-2">({jobStatus.progress_pct}%)</span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress
          value={progressValue}
          className={`h-2 ${
            jobStatus?.status === "completed"
              ? "[&>div]:bg-green-500"
              : jobStatus?.status === "failed"
              ? "[&>div]:bg-red-500"
              : ""
          }`}
        />

        {jobStatus?.error && (
          <div className="text-sm text-destructive mt-2">
            Error: {jobStatus.error}
          </div>
        )}

        {showConflict && jobStatus?.result?.conflict && (
          <div className="text-sm text-amber-600 mt-2 font-medium">
            Conflict: Duplicate content detected.
          </div>
        )}

        {isTerminal && onDismiss && (
          <Button variant="outline" size="sm" onClick={onDismiss}>
            Dismiss
          </Button>
        )}

        {showLogs && (
          <LogViewer enabled={jobStatus?.status === "running" || jobStatus?.status === "queued"} />
        )}
      </CardContent>
    </Card>
  );
}
