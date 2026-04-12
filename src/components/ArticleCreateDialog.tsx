import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useCreateArticle } from "../hooks/useApi";
import { useToast } from "../hooks/use-toast";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";

interface ArticleCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ArticleCreateDialog({ open, onOpenChange }: ArticleCreateDialogProps) {
  const { toast } = useToast();
  const navigate = useNavigate();

  const createArticle = useCreateArticle();

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      text: "",
      title: "",
      source_uri: "",
      source_type: "article",
    },
  });

  const onSubmit = (data: any) => {
    const payload = { ...data };
    if (!payload.title) delete payload.title;
    if (!payload.source_uri) delete payload.source_uri;

    createArticle.mutate(payload, {
      onSuccess: (res) => {
        reset();
        onOpenChange(false);
        navigate(`/articles/${res.article_id}`);
        toast({ title: "Article creation started" });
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

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        onInteractOutside={(e) => { if (createArticle.isPending) e.preventDefault(); }}
        onEscapeKeyDown={(e) => { if (createArticle.isPending) e.preventDefault(); }}
      >
        <DialogHeader>
          <DialogTitle>Add Article</DialogTitle>
          <DialogDescription>
            Paste text to create a new article. It will be split into notes automatically.
          </DialogDescription>
        </DialogHeader>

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
              className="min-h-[200px]"
            />
          </div>
          <Button type="submit" disabled={createArticle.isPending}>
            {createArticle.isPending ? "Submitting..." : "Create Article"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
