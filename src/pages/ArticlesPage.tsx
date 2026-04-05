import { useState } from "react";
import { Link } from "react-router-dom";
import { useArticlesList } from "../hooks/useApi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Search, Plus } from "lucide-react";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import ArticleCreateDialog from "../components/ArticleCreateDialog";

export default function ArticlesPage() {
  const { data: articles, isLoading, error } = useArticlesList();
  const [searchTerm, setSearchTerm] = useState("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const filteredArticles = articles?.filter(article => 
    article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (article.tags && article.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())))
  );

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col space-y-2 md:flex-row md:justify-between md:items-end md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Articles</h1>
          <p className="text-muted-foreground">Manage full articles and documents.</p>
        </div>
        
        <Button className="gap-2" onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4" /> Add Article
        </Button>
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

      <ArticleCreateDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
    </div>
  );
}