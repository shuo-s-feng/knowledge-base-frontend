import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";

const API_BASE = "http://localhost:8000";

interface MarkdownRendererProps {
  children: string;
  className?: string;
  noteLinks?: Map<string, string>;
}

function resolveNoteReferences(
  markdown: string,
  noteLinks: Map<string, string>,
): string {
  // Pass 1: Double brackets [[note_ID]]
  let result = markdown.replace(
    /\[\[(note_[A-Z0-9]{26})\]\]/g,
    (_match, noteId) => {
      const title = noteLinks.get(noteId) ?? noteId;
      return `[${title}](/notes/${noteId})`;
    },
  );

  // Pass 2: Single brackets [note_ID] not followed by ( (avoid clobbering existing links)
  result = result.replace(
    /\[(note_[A-Z0-9]{26})\](?!\()/g,
    (_match, noteId) => {
      const title = noteLinks.get(noteId) ?? noteId;
      return `[${title}](/notes/${noteId})`;
    },
  );

  return result;
}

export default function MarkdownRenderer({ children, className, noteLinks }: MarkdownRendererProps) {
  const processedMarkdown = noteLinks
    ? resolveNoteReferences(children, noteLinks)
    : children;

  return (
    <div className={className ?? "prose dark:prose-invert max-w-none"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src, alt, ...props }) => {
            const resolvedSrc =
              src?.startsWith("/api/") ? `${API_BASE}${src}` : src;
            return (
              <img
                src={resolvedSrc}
                alt={alt || ""}
                className="max-w-full h-auto rounded-lg"
                loading="lazy"
                {...props}
              />
            );
          },
          a: ({ href, children, ...props }) => {
            if (href?.startsWith("/notes/")) {
              return (
                <Link
                  to={href}
                  className="no-underline inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
                  {...props}
                >
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  {children}
                </Link>
              );
            }
            return <a href={href} {...props}>{children}</a>;
          },
        }}
      >
        {processedMarkdown}
      </ReactMarkdown>
    </div>
  );
}
