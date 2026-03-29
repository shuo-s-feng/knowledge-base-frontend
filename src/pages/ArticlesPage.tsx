import { useState } from "react";
import { Link } from "react-router-dom";
import { useArticlesList, useCreateArticle } from "../hooks/useApi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Search, Plus } from "lucide-react";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { useToast } from "../hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";

export default function ArticlesPage() {
  const { data: articles, isLoading, error } = useArticlesList();
  const createArticle = useCreateArticle();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    title: "",
    text: "",
    source_uri: "",
    source_type: "article",
  });

  const filteredArticles = articles?.filter(article => 
    article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (article.tags && article.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())))
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.text.trim()) {
      toast({ variant: "destructive", title: "Content is required" });
      return;
    }
    createArticle.mutate(createForm, {
      onSuccess: (res) => {
        toast({
          title: "Article Created",
          description: `Job ID: ${res.job_id}`,
        });
        setIsDialogOpen(false);
        setCreateForm({ title: "", text: "", source_uri: "", source_type: "article" });
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Creation Failed",
          description: err.message,
        });
      }
    });
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col space-y-2 md:flex-row md:justify-between md:items-end md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Articles</h1>
          <p className="text-muted-foreground">Manage full articles and documents.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Add Article
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create Article</DialogTitle>
              <DialogDescription>
                Add a new article. This will automatically split it into notes in the background.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Title (Optional)</label>
                <Input 
                  placeholder="Leave blank to auto-detect" 
                  value={createForm.title}
                  onChange={e => setCreateForm({...createForm, title: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Source URL (Optional)</label>
                <Input 
                  placeholder="https://example.com/article" 
                  value={createForm.source_uri}
                  onChange={e => setCreateForm({...createForm, source_uri: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Content *</label>
                <Textarea 
                  placeholder="Paste the full text here..." 
                  className="min-h-[200px]"
                  value={createForm.text}
                  onChange={e => setCreateForm({...createForm, text: e.target.value})}
                  required
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createArticle.isPending}>
                  {createArticle.isPending ? "Creating..." : "Create Article"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search by title or tag..." 
          className="pl-9"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="h-40">
              <CardHeader>
                <Skeleton className="h-5 w-2/3 mb-2" />
                <Skeleton className="h-4 w-1/3" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-4/5" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {error && (
        <div className="text-destructive">Failed to load articles.</div>
      )}

      {!isLoading && !error && filteredArticles && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredArticles.map((article) => (
            <Link key={article.article_id} to={`/articles/${article.article_id}`}>
              <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant={article.status === 'active' ? 'default' : 'secondary'} className="mb-2">
                      {article.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(article.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                  <CardTitle className="line-clamp-2 leading-tight">{article.title}</CardTitle>
                  <CardDescription className="truncate mt-1">
                    {article.note_count} {article.note_count === 1 ? 'note' : 'notes'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto">
                  <div className="flex flex-wrap gap-1">
                    {article.tags && article.tags.slice(0, 3).map(tag => (
                      <Badge key={tag} variant="outline" className="text-xs font-normal">
                        {tag}
                      </Badge>
                    ))}
                    {article.tags && article.tags.length > 3 && (
                      <Badge variant="outline" className="text-xs font-normal">
                        +{article.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
          
          {filteredArticles.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              No articles found matching your search.
            </div>
          )}
        </div>
      )}
    </div>
  );
}