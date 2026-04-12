import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronRight, ExternalLink, Edit, Trash, Save, X, FileText } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useArticle, useUpdateArticle, useDeleteArticle, useJobPolling, useActiveArticleJob } from "../hooks/useApi";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { useToast } from "../hooks/use-toast";
import JobProgressBanner from "../components/JobProgressBanner";
import MarkdownRenderer from "../components/MarkdownRenderer";
import ArticleSubgraph from "../components/ArticleSubgraph";
import IngestionTraceTimeline from "../components/IngestionTraceTimeline";
import type { GraphTrace } from "../types";

export default function ArticleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: article, isLoading, error } = useArticle(id);
  const updateArticle = useUpdateArticle();
  const deleteArticle = useDeleteArticle();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const { data: jobStatus } = useJobPolling(activeJobId);
  const [deleteJobId, setDeleteJobId] = useState<string | null>(null);
  const { data: deleteJobStatus } = useJobPolling(deleteJobId);

  useEffect(() => {
    if (!deleteJobId || !deleteJobStatus) return;

    if (deleteJobStatus.status === "completed") {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      toast({ title: "Article Deleted" });
      navigate("/articles");
    }

    if (deleteJobStatus.status === "failed") {
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: deleteJobStatus.error || "Unknown error",
      });
      setDeleteJobId(null);
    }
  }, [deleteJobStatus?.status]);

  // Recover in-flight jobs after navigation or refresh
  const { data: recoveredJob } = useActiveArticleJob(id);

  useEffect(() => {
    if (!recoveredJob) return;
    if (activeJobId || deleteJobId) return; // Don't overwrite a job triggered this session

    if (recoveredJob.job_type === "delete_article") {
      setDeleteJobId(recoveredJob.job_id);
    } else {
      setActiveJobId(recoveredJob.job_id);
    }
  }, [recoveredJob]);

  const [editForm, setEditForm] = useState({
    title: "",
    raw_text: "",
    tags: "",
    source_type: "",
    source_uri: "",
  });

  useEffect(() => {
    if (article && !isEditing) {
      setEditForm({
        title: article.title || "",
        raw_text: article.raw_text || "",
        tags: article.tags?.join(", ") || "",
        source_type: article.source_type || "",
        source_uri: article.source_uri || "",
      });
    }
  }, [article, isEditing]);

  const handleUpdate = () => {
    if (!id) return;
    const data = {
      title: editForm.title,
      raw_text: editForm.raw_text,
      tags: editForm.tags.split(",").map(t => t.trim()).filter(Boolean),
      source_type: editForm.source_type,
      source_uri: editForm.source_uri,
    };
    
    updateArticle.mutate({ articleId: id, data }, {
      onSuccess: (res) => {
        toast({ title: "Article Updated" });
        setIsEditing(false);
        if (res.job_id) {
          setActiveJobId(res.job_id);
          toast({
            title: "Re-processing Started",
            description: `Text changed, job ID: ${res.job_id}`,
          });
        }
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Update Failed",
          description: err.message,
        });
      }
    });
  };

  const handleDelete = () => {
    if (!id) return;
    if (window.confirm("Are you sure you want to delete this article? This will also delete all child notes.")) {
      deleteArticle.mutate(id, {
        onSuccess: (res) => {
          setDeleteJobId(res.job_id);
          toast({
            title: "Deleting Article",
            description: "Deletion in progress...",
          });
        },
        onError: (err: any) => {
          toast({
            variant: "destructive",
            title: "Delete Failed",
            description: err.message,
          });
        }
      });
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading article...</div>;
  }

  if (error || !article) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-destructive text-lg font-medium">Failed to load article</div>
        <Button asChild variant="outline">
          <Link to="/articles">
            Back to Articles
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground min-w-0">
          <Link to="/articles" className="hover:text-foreground transition-colors shrink-0">
            Articles
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="text-foreground font-medium truncate max-w-[300px]">{article.title}</span>
        </nav>
        <div className="flex gap-2 shrink-0">
          {!isEditing ? (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2" 
                onClick={() => setIsEditing(true)}
              >
                <Edit className="h-4 w-4" /> 
                Edit
              </Button>
              <Button 
                variant="destructive" 
                size="sm" 
                className="gap-2" 
                onClick={handleDelete}
                disabled={deleteArticle.isPending}
              >
                <Trash className="h-4 w-4" /> 
                Delete
              </Button>
            </>
          ) : (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2" 
                onClick={() => setIsEditing(false)}
                disabled={updateArticle.isPending}
              >
                <X className="h-4 w-4" /> 
                Cancel
              </Button>
              <Button 
                variant="default" 
                size="sm" 
                className="gap-2" 
                onClick={handleUpdate}
                disabled={updateArticle.isPending}
              >
                <Save className="h-4 w-4" /> 
                {updateArticle.isPending ? "Saving..." : "Save"}
              </Button>
            </>
          )}
        </div>
      </div>

      {activeJobId && (
        <JobProgressBanner
          jobStatus={jobStatus}
          title="Re-processing article..."
          onDismiss={() => setActiveJobId(null)}
          showConflict
          showLogs
        />
      )}

      {deleteJobId && (
        <JobProgressBanner
          jobStatus={deleteJobStatus}
          title="Deleting article..."
          variant="destructive"
          onDismiss={() => setDeleteJobId(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 pb-12">
        <div className="lg:col-span-3 space-y-6">
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Title</label>
                <Input 
                  value={editForm.title} 
                  onChange={(e) => setEditForm({...editForm, title: e.target.value})} 
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Raw Text</label>
                <Textarea 
                  value={editForm.raw_text} 
                  onChange={(e) => setEditForm({...editForm, raw_text: e.target.value})}
                  className="min-h-[400px] font-mono"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Note: Editing the raw text will cause the article to be re-split into new child notes.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight break-words">{article.title}</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant={article.status === 'active' ? 'default' : 'secondary'}>{article.status}</Badge>
                  <span>•</span>
                  <span>Updated {new Date(article.updated_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="bg-card border rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4 border-b pb-2">Child Notes ({article.note_count})</h3>
                {article.notes && article.notes.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {article.notes.map((note) => (
                      <Link key={note.note_id} to={`/notes/${note.note_id}`} state={{ fromArticle: { id: article.article_id, title: article.title } }}>
                        <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer">
                          <CardHeader className="p-4 pb-2">
                            <div className="flex justify-between items-start mb-1">
                              <Badge variant="outline" className="text-[10px] h-5">{note.status}</Badge>
                            </div>
                            <CardTitle className="text-sm line-clamp-2">{note.title}</CardTitle>
                          </CardHeader>
                          <CardContent className="p-4 pt-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <FileText className="h-3 w-3" /> Note
                              </div>
                              <div className="flex items-center gap-1.5">
                                {note.needs_review && (
                                  <Badge className="bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700 text-[10px] h-4 px-1">
                                    Review
                                  </Badge>
                                )}
                                {note.credibility_score != null && (
                                  <span
                                    className={`inline-block h-2 w-2 rounded-full ${
                                      note.credibility_score >= 0.8 ? 'bg-green-500' :
                                      note.credibility_score >= 0.5 ? 'bg-yellow-500' : 'bg-red-500'
                                    }`}
                                    title={`Credibility: ${(note.credibility_score * 100).toFixed(0)}%`}
                                  />
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground italic">No child notes found.</div>
                )}
              </div>

              {article.raw_text && (
                <div className="bg-card border rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4 border-b pb-2">Raw Text Preview</h3>
                  <div className="bg-muted/50 p-4 rounded overflow-auto max-h-[500px]">
                    <MarkdownRenderer className="prose dark:prose-invert max-w-none text-sm">
                      {article.raw_text}
                    </MarkdownRenderer>
                  </div>
                </div>
              )}

              {/* Knowledge Graph subgraph */}
              <details open className="bg-card border rounded-lg">
                <summary className="text-lg font-semibold p-6 pb-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-muted/30 rounded-t-lg transition-colors flex items-center justify-between">
                  Knowledge Graph
                  <svg className="h-5 w-5 text-muted-foreground transition-transform [details[open]>&]:rotate-90" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                  </svg>
                </summary>
                <div className="px-6 pb-6">
                  <ArticleSubgraph articleId={article.article_id} />
                </div>
              </details>

              {/* Ingestion trace (shown when job result has graph_trace) */}
              {jobStatus?.status === "completed" && (jobStatus.result as any)?.graph_trace && (
                <details className="bg-card border rounded-lg">
                  <summary className="text-lg font-semibold p-6 pb-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-muted/30 rounded-t-lg transition-colors flex items-center justify-between">
                    Ingestion Trace
                    <svg className="h-5 w-5 text-muted-foreground transition-transform [details[open]>&]:rotate-90" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                    </svg>
                  </summary>
                  <div className="px-6 pb-6">
                    <IngestionTraceTimeline graphTrace={(jobStatus.result as any).graph_trace as GraphTrace} />
                  </div>
                </details>
              )}
            </>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium mb-1 block">Tags (comma separated)</label>
                    <Input 
                      value={editForm.tags} 
                      onChange={(e) => setEditForm({...editForm, tags: e.target.value})} 
                      placeholder="tag1, tag2"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block">Source Type</label>
                    <Input 
                      value={editForm.source_type} 
                      onChange={(e) => setEditForm({...editForm, source_type: e.target.value})} 
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block">Source URI</label>
                    <Input 
                      value={editForm.source_uri} 
                      onChange={(e) => setEditForm({...editForm, source_uri: e.target.value})} 
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Article ID</div>
                    <div className="font-mono text-xs break-all bg-muted p-1.5 rounded">{article.article_id}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Source Type</div>
                    <div className="capitalize">{article.source_type}</div>
                  </div>
                  {article.source_uri && (
                    <div>
                      <div className="font-medium text-muted-foreground mb-1">Source URI</div>
                      <a 
                        href={article.source_uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center gap-1 break-all"
                      >
                        {article.source_uri} <ExternalLink className="h-3 w-3 inline-block flex-shrink-0" />
                      </a>
                    </div>
                  )}
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Created</div>
                    <div>{new Date(article.created_at).toLocaleString()}</div>
                  </div>
                  
                  {article.tags && article.tags.length > 0 && (
                    <div>
                      <div className="font-medium text-muted-foreground mb-2">Tags</div>
                      <div className="flex flex-wrap gap-1.5">
                        {article.tags.map(tag => (
                          <Badge key={tag} variant="secondary" className="font-normal">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}