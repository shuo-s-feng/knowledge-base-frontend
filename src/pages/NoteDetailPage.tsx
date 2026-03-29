import { useParams, Link } from "react-router-dom";
import { ArrowLeft, RefreshCw, ExternalLink } from "lucide-react";
import { useNote, useReindexNote } from "../hooks/useApi";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { useToast } from "../hooks/use-toast";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function NoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: note, isLoading, error } = useNote(id);
  const reindex = useReindexNote();
  const { toast } = useToast();

  const handleReindex = () => {
    if (!id) return;
    reindex.mutate(id, {
      onSuccess: (res) => {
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

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading note...</div>;
  }

  if (error || !note) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-destructive text-lg font-medium">Failed to load note</div>
        <Button asChild variant="outline">
          <Link to="/notes">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Notes
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link to="/notes">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2" 
          onClick={handleReindex}
          disabled={reindex.isPending}
        >
          <RefreshCw className={`h-4 w-4 ${reindex.isPending ? "animate-spin" : ""}`} /> 
          Reindex Note
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 pb-12">
        <div className="lg:col-span-3 space-y-6">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">{note.title}</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant={note.status === 'active' ? 'default' : 'secondary'}>{note.status}</Badge>
              <span>•</span>
              <span>Updated {new Date(note.updated_at).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="markdown-content prose dark:prose-invert max-w-none bg-card border rounded-lg p-6 md:p-8">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {note.body || "*No content body available.*"}
            </ReactMarkdown>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
