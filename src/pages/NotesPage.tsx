import { Link } from "react-router-dom";
import { useNotesList } from "../hooks/useApi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Search } from "lucide-react";
import { Input } from "../components/ui/input";
import { useState } from "react";

export default function NotesPage() {
  const { data: notes, isLoading, error } = useNotesList();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredNotes = notes?.filter(note => 
    note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Note Browser</h1>
        <p className="text-muted-foreground">Browse and manage content in the knowledge base.</p>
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
        <div className="text-destructive">Failed to load notes.</div>
      )}

      {!isLoading && !error && filteredNotes && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <Link key={note.note_id} to={`/notes/${note.note_id}`}>
              <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={note.status === 'active' ? 'default' : 'secondary'}>
                        {note.status}
                      </Badge>
                      {note.needs_review && (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700">
                          Needs Review
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {note.credibility_score != null && (
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${
                            note.credibility_score >= 0.8 ? 'bg-green-500' :
                            note.credibility_score >= 0.5 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          title={`Credibility: ${(note.credibility_score * 100).toFixed(0)}%`}
                        />
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(note.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <CardTitle className="line-clamp-2 leading-tight">{note.title}</CardTitle>
                  <CardDescription className="truncate">
                    {note.source_type}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1 mt-auto">
                    {note.tags.slice(0, 3).map(tag => (
                      <Badge key={tag} variant="outline" className="text-xs font-normal">
                        {tag}
                      </Badge>
                    ))}
                    {note.tags.length > 3 && (
                      <Badge variant="outline" className="text-xs font-normal">
                        +{note.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
          
          {filteredNotes.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              No notes found matching your search.
            </div>
          )}
        </div>
      )}
    </div>
  );
}