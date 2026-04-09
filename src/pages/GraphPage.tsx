import { useCallback, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ForceGraph2D from "react-force-graph-2d";
import { useGraphData } from "../hooks/useApi";
import type { GraphNode } from "../types";

const NODE_COLORS: Record<string, string> = {
  note: "#3b82f6",
  entity: "#f59e0b",
  topic: "#10b981",
};

const NODE_SIZES: Record<string, number> = {
  note: 8,
  entity: 4,
  topic: 6,
};

export default function GraphPage() {
  const { data, isLoading, error } = useGraphData();
  const navigate = useNavigate();
  const graphRef = useRef<any>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [showEntities, setShowEntities] = useState(true);
  const [showTopics, setShowTopics] = useState(true);

  const filteredData = useMemo(() => {
    if (!data) return { nodes: [], links: [] };
    const hiddenTypes = new Set<string>();
    if (!showEntities) hiddenTypes.add("entity");
    if (!showTopics) hiddenTypes.add("topic");

    const visibleNodes = data.nodes.filter((n) => !hiddenTypes.has(n.type));
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const getId = (v: any): string => (typeof v === "object" && v !== null ? v.id : v);
    const visibleLinks = data.links.filter(
      (l) =>
        visibleIds.has(getId(l.source)) &&
        visibleIds.has(getId(l.target))
    );
    return { nodes: visibleNodes, links: visibleLinks };
  }, [data, showEntities, showTopics]);

  const handleNodeClick = useCallback(
    (node: any) => {
      if (node.type === "note") {
        navigate(`/notes/${node.id}`);
      }
    },
    [navigate]
  );

  const paintNode = useCallback(
    (node: any, ctx: CanvasRenderingContext2D) => {
      const size = NODE_SIZES[node.type] || 5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, size, 0, 2 * Math.PI);
      ctx.fillStyle = NODE_COLORS[node.type] || "#6b7280";
      ctx.fill();

      if (node.type === "note") {
        ctx.font = "3px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#9ca3af";
        ctx.fillText(
          node.label?.substring(0, 30) || "",
          node.x,
          node.y + size + 4
        );
      }
    },
    []
  );

  const paintNodeArea = useCallback(
    (node: any, color: string, ctx: CanvasRenderingContext2D) => {
      const size = NODE_SIZES[node.type] || 5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, size + 2, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    },
    []
  );

  const entityCount = data?.nodes.filter((n) => n.type === "entity").length ?? 0;
  const topicCount = data?.nodes.filter((n) => n.type === "topic").length ?? 0;
  const noteCount = data?.nodes.filter((n) => n.type === "note").length ?? 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Loading graph data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full text-destructive">
        Failed to load graph data.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Knowledge Graph</h1>
          <p className="text-muted-foreground">
            {noteCount} notes, {entityCount} entities, {topicCount} topics
          </p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showEntities}
              onChange={(e) => setShowEntities(e.target.checked)}
              className="rounded"
            />
            Entities ({entityCount})
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showTopics}
              onChange={(e) => setShowTopics(e.target.checked)}
              className="rounded"
            />
            Topics ({topicCount})
          </label>
        </div>
      </div>

      {hoveredNode && (
        <div className="absolute top-20 right-8 bg-card border rounded-md p-3 shadow-lg z-10 text-sm">
          <div className="font-medium">{hoveredNode.label}</div>
          <div className="text-muted-foreground capitalize">{hoveredNode.type}</div>
        </div>
      )}

      <div className="flex-1 border rounded-lg overflow-hidden bg-background">
        <ForceGraph2D
          ref={graphRef}
          graphData={filteredData}
          nodeId="id"
          nodeCanvasObject={paintNode}
          nodePointerAreaPaint={paintNodeArea}
          linkColor={() => "rgba(156,163,175,0.3)"}
          linkWidth={1}
          onNodeClick={handleNodeClick}
          onNodeHover={(node: any) => setHoveredNode(node as GraphNode | null)}
          cooldownTicks={100}
          enableZoomInteraction={true}
          enablePanInteraction={true}
        />
      </div>

      <div className="flex items-center gap-6 mt-3 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" /> Notes
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Entities
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Topics
        </span>
      </div>
    </div>
  );
}
