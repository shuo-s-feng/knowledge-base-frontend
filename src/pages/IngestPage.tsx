import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { useToast } from "../hooks/use-toast";
import { useIngestRaw, useIngestFile, useJobPolling } from "../hooks/useApi";

export default function IngestPage() {
  const { toast } = useToast();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const ingestRaw = useIngestRaw();
  const ingestFile = useIngestFile();
  const { data: jobStatus, isLoading: isJobLoading } = useJobPolling(activeJobId);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      text: "",
      title: "",
      source_uri: "",
    },
  });

  const onSubmitRaw = (data: any) => {
    ingestRaw.mutate(data, {
      onSuccess: (res) => {
        setActiveJobId(res.job_id);
        toast({
          title: "Ingestion started",
          description: `Job ID: ${res.job_id}`,
        });
        reset();
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Ingestion failed",
          description: err.message,
        });
      },
    });
  };

  const onSubmitFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    ingestFile.mutate(formData, {
      onSuccess: (res) => {
        setActiveJobId(res.job_id);
        toast({
          title: "File ingestion started",
          description: `Job ID: ${res.job_id}`,
        });
        setFile(null);
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Upload failed",
          description: err.message,
        });
      },
    });
  };

  return (
    <div className="flex flex-col h-full space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Ingest Content</h1>
        <p className="text-muted-foreground">Add new information to the knowledge base.</p>
      </div>

      <Tabs defaultValue="raw" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="raw">Raw Text</TabsTrigger>
          <TabsTrigger value="file">File Upload</TabsTrigger>
        </TabsList>
        
        <TabsContent value="raw">
          <Card>
            <CardHeader>
              <CardTitle>Paste Text</CardTitle>
              <CardDescription>Directly paste content to be indexed.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmitRaw)} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Title (Optional)</label>
                  <Input {...register("title")} placeholder="My Article Title" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Source URL (Optional)</label>
                  <Input {...register("source_uri")} placeholder="https://example.com/article" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Content *</label>
                  <Textarea 
                    {...register("text", { required: true })} 
                    placeholder="Paste the full text here..." 
                    className="min-h-[200px]"
                  />
                </div>
                <Button type="submit" disabled={ingestRaw.isPending}>
                  {ingestRaw.isPending ? "Submitting..." : "Ingest Text"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="file">
          <Card>
            <CardHeader>
              <CardTitle>Upload File</CardTitle>
              <CardDescription>Upload Markdown or text files.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmitFile} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">File *</label>
                  <Input 
                    type="file" 
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>
                <Button type="submit" disabled={!file || ingestFile.isPending}>
                  {ingestFile.isPending ? "Uploading..." : "Upload & Ingest"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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