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
                <Link to={href} className="text-primary hover:underline font-medium" {...props}>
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
