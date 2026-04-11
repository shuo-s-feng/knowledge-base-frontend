import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import { useArticleGraph } from "../hooks/useApi";
import { Badge } from "./ui/badge";
import type { GraphNode } from "../types";

const NODE_COLORS: Record<string, string> = {
  note: "#3b82f6",
  article: "#a855f7",
  entity: "#f59e0b",
  topic: "#10b981",
};

const NODE_SIZES: Record<string, number> = {
  note: 8,
  article: 10,
  entity: 4,
  topic: 6,
};

function getId(v: any): string {
  return typeof v === "object" && v !== null ? v.id : v;
}

const GRAPH_HEIGHT = 400;

export default function ArticleSubgraph({ articleId }: { articleId: string }) {
  const { data, isLoading, error } = useArticleGraph(articleId);
  const graphRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Build adjacency map for neighbor highlighting
  const adjacency = useMemo(() => {
    if (!data) return new Map<string, Set<string>>();
    const adj = new Map<string, Set<string>>();
    for (const link of data.links) {
      const src = getId(link.source);
      const tgt = getId(link.target);
      if (!adj.has(src)) adj.set(src, new Set());
      if (!adj.has(tgt)) adj.set(tgt, new Set());
      adj.get(src)!.add(tgt);
      adj.get(tgt)!.add(src);
    }
    return adj;
  }, [data]);

  const highlightIds = useMemo(() => {
    if (!selectedId) return null;
    const ids = new Set<string>([selectedId]);
    for (const neighbor of adjacency.get(selectedId) ?? []) {
      ids.add(neighbor);
    }
    return ids;
  }, [selectedId, adjacency]);

  const paintNode = useCallback(
    (node: any, ctx: CanvasRenderingContext2D) => {
      const gNode = node as GraphNode & { x: number; y: number };
      const r = NODE_SIZES[gNode.type] || 4;
      const color = NODE_COLORS[gNode.type] || "#888";
      const dimmed = highlightIds && !highlightIds.has(gNode.id);

      ctx.beginPath();
      ctx.arc(gNode.x, gNode.y, r, 0, 2 * Math.PI);
      ctx.fillStyle = dimmed ? `${color}30` : color;
      ctx.fill();

      // Label
      const label = gNode.label ?? "";
      const fontSize = gNode.type === "article" ? 4 : 3;
      ctx.font = `${fontSize}px Sans-Serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = dimmed ? "#88888840" : "#888";
      ctx.fillText(label, gNode.x, gNode.y + r + 1, 60);
    },
    [highlightIds],
  );

  const handleClick = useCallback((node: any) => {
    setSelectedId((prev) => (prev === node.id ? null : node.id));
  }, []);

  // Stats
  const stats = useMemo(() => {
    if (!data) return null;
    const counts: Record<string, number> = {};
    for (const n of data.nodes) {
      counts[n.type] = (counts[n.type] || 0) + 1;
    }
    return { ...counts, links: data.links.length };
  }, [data]);

  const ready = !isLoading && !error && data && data.nodes.length > 0;

  return (
    <div className="space-y-2">
      {/* Stat badges */}
      {stats && (
        <div className="flex flex-wrap gap-1.5">
          {stats.note && <Badge variant="outline" className="text-[10px]" style={{ borderColor: NODE_COLORS.note }}>{stats.note} notes</Badge>}
          {stats.entity && <Badge variant="outline" className="text-[10px]" style={{ borderColor: NODE_COLORS.entity }}>{stats.entity} entities</Badge>}
          {stats.topic && <Badge variant="outline" className="text-[10px]" style={{ borderColor: NODE_COLORS.topic }}>{stats.topic} topics</Badge>}
          {stats.links != null && <Badge variant="outline" className="text-[10px]">{stats.links} links</Badge>}
        </div>
      )}

      {/* Container is always rendered so the ResizeObserver can measure it */}
      <div ref={containerRef} className="border rounded-lg overflow-hidden bg-muted/30" style={{ height: GRAPH_HEIGHT }}>
        {isLoading && (
          <div className="text-sm text-muted-foreground animate-pulse py-8 text-center">Loading graph...</div>
        )}
        {error && (
          <div className="text-sm text-destructive py-4 text-center">Failed to load graph data.</div>
        )}
        {!isLoading && !error && data && data.nodes.length === 0 && (
          <div className="text-sm text-muted-foreground italic py-4 text-center">No graph data available for this article.</div>
        )}
        {ready && containerWidth > 0 && (
          <ForceGraph2D
            ref={graphRef}
            graphData={data}
            nodeCanvasObject={paintNode}
            nodePointerAreaPaint={(node: any, color: string, ctx: CanvasRenderingContext2D) => {
              const r = NODE_SIZES[(node as GraphNode).type] || 4;
              ctx.beginPath();
              ctx.arc(node.x, node.y, r + 2, 0, 2 * Math.PI);
              ctx.fillStyle = color;
              ctx.fill();
            }}
            linkColor={() => "rgba(128,128,128,0.2)"}
            linkWidth={0.5}
            onNodeClick={handleClick}
            onBackgroundClick={() => setSelectedId(null)}
            width={containerWidth}
            height={GRAPH_HEIGHT}
            cooldownTicks={80}
            d3VelocityDecay={0.4}
          />
        )}
      </div>
    </div>
  );
}
