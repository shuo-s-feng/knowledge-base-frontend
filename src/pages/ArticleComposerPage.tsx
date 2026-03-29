import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { useToast } from "../hooks/use-toast";
import { useCreateArticle, useJobPolling } from "../hooks/useApi";

export default function ArticleComposerPage() {
  const { toast } = useToast();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  const createArticle = useCreateArticle();
  const { data: jobStatus } = useJobPolling(activeJobId);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      text: "",
      title: "",
      source_uri: "",
      source_type: "article",
    },
  });

  const onSubmit = (data: any) => {
    // Only send non-empty fields to backend
    const payload = { ...data };
    if (!payload.title) delete payload.title;
    if (!payload.source_uri) delete payload.source_uri;

    createArticle.mutate(payload, {
      onSuccess: (res) => {
        setActiveJobId(res.job_id);
        toast({
          title: "Article creation started",
          description: `Job ID: ${res.job_id}`,
        });
        reset();
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Creation failed",
          description: err.message,
        });
      },
    });
  };

  return (
    <div className="flex flex-col h-full space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Compose Article</h1>
        <p className="text-muted-foreground">Add new information to the knowledge base.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Article Content</CardTitle>
          <CardDescription>Paste text to create a new article. It will be split into notes automatically.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title (Optional)</label>
              <Input {...register("title")} placeholder="Leave blank to auto-detect" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Source URL (Optional)</label>
                <Input {...register("source_uri")} placeholder="https://example.com/article" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Source Type</label>
                <Input {...register("source_type")} placeholder="article" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Content *</label>
              <Textarea 
                {...register("text", { required: true })} 
                placeholder="Paste the full text here..." 
                className="min-h-[300px]"
              />
            </div>
            <Button type="submit" disabled={createArticle.isPending}>
              {createArticle.isPending ? "Submitting..." : "Create Article"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Job Monitor Inline */}
      {activeJobId && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Active Job: {activeJobId}</CardTitle>
            <CardDescription>
              Status: <span className="font-semibold capitalize">{jobStatus?.status || "Loading..."}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {jobStatus?.status === 'queued' && <Progress value={25} className="h-2" />}
            {jobStatus?.status === 'running' && <Progress value={65} className="h-2" />}
            {jobStatus?.status === 'completed' && <Progress value={100} className="h-2 bg-green-500" />}
            {jobStatus?.status === 'failed' && <Progress value={100} className="h-2 bg-red-500" />}
            
            {jobStatus?.error && (
              <div className="text-sm text-destructive mt-2">
                Error: {jobStatus.error}
              </div>
            )}

            {jobStatus?.result?.conflict && (
              <div className="text-sm text-amber-600 mt-2 font-medium">
                Conflict: Duplicate content detected.
              </div>
            )}
            
            {(jobStatus?.status === 'completed' || jobStatus?.status === 'failed') && (
              <Button variant="outline" size="sm" onClick={() => setActiveJobId(null)}>
                Dismiss
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
