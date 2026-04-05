import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API_BASE = "http://localhost:8000";

interface MarkdownRendererProps {
  children: string;
  className?: string;
}

export default function MarkdownRenderer({ children, className }: MarkdownRendererProps) {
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
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
