import { useState, useEffect } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { ChevronRight, RefreshCw, ExternalLink, Edit, Trash, Save, X } from "lucide-react";
import { useNote, useReindexNote, useUpdateNote, useDeleteNote, useJobPolling } from "../hooks/useApi";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { useToast } from "../hooks/use-toast";
import JobProgressBanner from "../components/JobProgressBanner";
import MarkdownRenderer from "../components/MarkdownRenderer";

interface LocationState {
  fromArticle?: { id: string; title: string };
  fromQuery?: { id: string; text: string };
}

export default function NoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState | null;
  const fromArticle = locationState?.fromArticle;
  const fromQuery = locationState?.fromQuery;
  const { data: note, isLoading, error } = useNote(id);
  const reindex = useReindexNote();
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [reindexJobId, setReindexJobId] = useState<string | null>(null);
  const { data: reindexJobStatus } = useJobPolling(reindexJobId);

  useEffect(() => {
    if (!reindexJobId || !reindexJobStatus) return;

    if (reindexJobStatus.status === "completed") {
      queryClient.invalidateQueries({ queryKey: ["note", id] });
      toast({ title: "Reindexing completed" });
      setReindexJobId(null);
    }

    if (reindexJobStatus.status === "failed") {
      toast({
        variant: "destructive",
        title: "Reindexing failed",
        description: reindexJobStatus.error || "Unknown error",
      });
      setReindexJobId(null);
    }
  }, [reindexJobStatus?.status]);
  const [editForm, setEditForm] = useState({
    title: "",
    body: "",
    tags: "",
    status: "",
    source_type: "",
    source_uri: "",
  });

  useEffect(() => {
    if (note) {
      setEditForm({
        title: note.title || "",
        body: note.body || "",
        tags: note.tags?.join(", ") || "",
        status: note.status || "active",
        source_type: note.source_type || "",
        source_uri: note.source_uri || "",
      });
    }
  }, [note, isEditing]);

  const handleReindex = () => {
    if (!id) return;
    reindex.mutate(id, {
      onSuccess: (res) => {
        setReindexJobId(res.job_id);
        toast({
          title: "Reindexing Started",
          description: `Job ID: ${res.job_id}`,
        });
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Reindex Failed",
          description: err.message,
        });
      }
    });
  };

  const handleUpdate = () => {
    if (!id) return;
    const data = {
      title: editForm.title,
      body: editForm.body,
      tags: editForm.tags.split(",").map(t => t.trim()).filter(Boolean),
      status: editForm.status,
      source_type: editForm.source_type,
      source_uri: editForm.source_uri,
    };
    
    updateNote.mutate({ noteId: id, data }, {
      onSuccess: () => {
        toast({ title: "Note Updated" });
        setIsEditing(false);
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
    if (window.confirm("Are you sure you want to delete this note? This action cannot be undone.")) {
      deleteNote.mutate(id, {
        onSuccess: () => {
          toast({ title: "Note Deleted" });
          navigate("/notes");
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
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading note...</div>;
  }

  if (error || !note) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-destructive text-lg font-medium">Failed to load note</div>
        <Button asChild variant="outline">
          <Link to={fromArticle ? `/articles/${fromArticle.id}` : "/notes"}>
            Back to {fromArticle ? "Article" : "Notes"}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground min-w-0">
          {fromQuery ? (
            <>
              <Link to="/" className="hover:text-foreground transition-colors shrink-0">
                Query History
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <Link to={`/query/${fromQuery.id}`} className="hover:text-foreground transition-colors truncate max-w-[200px]">
                {fromQuery.text}
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            </>
          ) : fromArticle ? (
            <>
              <Link to="/articles" className="hover:text-foreground transition-colors shrink-0">
                Articles
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <Link to={`/articles/${fromArticle.id}`} className="hover:text-foreground transition-colors truncate max-w-[200px]">
                {fromArticle.title}
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            </>
          ) : (
            <>
              <Link to="/notes" className="hover:text-foreground transition-colors shrink-0">
                Notes
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            </>
          )}
          <span className="text-foreground font-medium truncate max-w-[200px]">{note?.title}</span>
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
                variant="outline" 
                size="sm" 
                className="gap-2" 
                onClick={handleReindex}
                disabled={reindex.isPending}
              >
                <RefreshCw className={`h-4 w-4 ${reindex.isPending ? "animate-spin" : ""}`} /> 
                Reindex
              </Button>
              <Button 
                variant="destructive" 
                size="sm" 
                className="gap-2" 
                onClick={handleDelete}
                disabled={deleteNote.isPending}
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
                disabled={updateNote.isPending}
              >
                <X className="h-4 w-4" /> 
                Cancel
              </Button>
              <Button 
                variant="default" 
                size="sm" 
                className="gap-2" 
                onClick={handleUpdate}
                disabled={updateNote.isPending}
              >
                <Save className="h-4 w-4" /> 
                {updateNote.isPending ? "Saving..." : "Save"}
              </Button>
            </>
          )}
        </div>
      </div>

      {reindexJobId && reindexJobStatus && reindexJobStatus.status !== "completed" && reindexJobStatus.status !== "failed" && (
        <JobProgressBanner
          jobStatus={reindexJobStatus}
          title="Reindexing in progress"
          showLogs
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
                <label className="text-sm font-medium mb-1 block">Body (Markdown)</label>
                <Textarea 
                  value={editForm.body} 
                  onChange={(e) => setEditForm({...editForm, body: e.target.value})}
                  className="min-h-[400px] font-mono"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight break-words">{note.title}</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant={note.status === 'active' ? 'default' : 'secondary'}>{note.status}</Badge>
                  <span>•</span>
                  <span>Updated {new Date(note.updated_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="markdown-content bg-card border rounded-lg p-6 md:p-8">
                <MarkdownRenderer>
                  {note.body || "*No content body available.*"}
                </MarkdownRenderer>
              </div>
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
                    <label className="text-xs font-medium mb-1 block">Status</label>
                    <select 
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={editForm.status}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                    >
                      <option value="active">Active</option>
                      <option value="draft">Draft</option>
                      <option value="superseded">Superseded</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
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
                    <div className="font-medium text-muted-foreground mb-1">Note ID</div>
                    <div className="font-mono text-xs break-all bg-muted p-1.5 rounded">{note.note_id}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Path</div>
                    <div className="font-mono text-xs break-all">{note.path}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Source Type</div>
                    <div className="capitalize">{note.source_type}</div>
                  </div>
                  {note.source_uri && (
                    <div>
                      <div className="font-medium text-muted-foreground mb-1">Source URI</div>
                      <a 
                        href={note.source_uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center gap-1 break-all"
                      >
                        {note.source_uri} <ExternalLink className="h-3 w-3 inline-block flex-shrink-0" />
                      </a>
                    </div>
                  )}
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Created</div>
                    <div>{new Date(note.created_at).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Indexed</div>
                    <div>{note.indexed_at ? new Date(note.indexed_at).toLocaleString() : "Not indexed yet"}</div>
                  </div>
                  
                  {note.tags && note.tags.length > 0 && (
                    <div>
                      <div className="font-medium text-muted-foreground mb-2">Tags</div>
                      <div className="flex flex-wrap gap-1.5">
                        {note.tags.map(tag => (
                          <Badge key={tag} variant="secondary" className="font-normal">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {note.article_ids && note.article_ids.length > 0 && (
                    <div>
                      <div className="font-medium text-muted-foreground mb-2">Parent Articles</div>
                      <div className="space-y-1.5">
                        {note.article_ids.map(articleId => (
                          <Link
                            key={articleId}
                            to={`/articles/${articleId}`}
                            className="block text-xs font-mono text-primary hover:underline break-all"
                          >
                            {articleId}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {!isEditing && (note.decay_multiplier != null || note.credibility_score != null) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Scoring</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                {note.decay_multiplier != null && (
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Decay</div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            note.decay_multiplier >= 0.7 ? 'bg-green-500' :
                            note.decay_multiplier >= 0.4 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${(note.decay_multiplier * 100).toFixed(0)}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono w-12 text-right">
                        {(note.decay_multiplier * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                )}
                {note.credibility_score != null && (
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Credibility</div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            note.credibility_score >= 0.8 ? 'bg-green-500' :
                            note.credibility_score >= 0.5 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${(note.credibility_score * 100).toFixed(0)}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono w-12 text-right">
                        {(note.credibility_score * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                )}
                {note.access_count != null && (
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Access Count</div>
                    <div>{note.access_count}</div>
                  </div>
                )}
                {note.last_accessed_at && (
                  <div>
                    <div className="font-medium text-muted-foreground mb-1">Last Accessed</div>
                    <div>{new Date(note.last_accessed_at).toLocaleString()}</div>
                  </div>
                )}
                {note.needs_review && (
                  <Badge className="bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700">
                    Needs Review
                  </Badge>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}