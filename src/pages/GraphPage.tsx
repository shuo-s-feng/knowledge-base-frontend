import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ForceGraph2D from "react-force-graph-2d";
import { forceCollide } from "d3-force-3d";
import { X } from "lucide-react";
import { useGraphData, useNote, useArticle } from "../hooks/useApi";
import MarkdownRenderer from "../components/MarkdownRenderer";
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

/** BFS to find all nodes within `depth` hops of `startId`. */
function getNeighborIds(
  startId: string,
  adjacency: Map<string, Set<string>>,
  depth: number
): Set<string> {
  const visited = new Set<string>([startId]);
  let frontier = [startId];
  for (let d = 0; d < depth && frontier.length > 0; d++) {
    const next: string[] = [];
    for (const nid of frontier) {
      for (const neighbor of adjacency.get(nid) ?? []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          next.push(neighbor);
        }
      }
    }
    frontier = next;
  }
  return visited;
}

function NodeDetailPanel({
  node,
  onClose,
}: {
  node: GraphNode;
  onClose: () => void;
}) {
  const { data: noteData, isLoading: noteLoading } = useNote(
    node.type === "note" ? node.id : undefined
  );
  const { data: articleData, isLoading: articleLoading } = useArticle(
    node.type === "article" ? node.id : undefined
  );

  const isLoading = noteLoading || articleLoading;
  const title = noteData?.title ?? articleData?.title ?? node.label;
  const body = noteData?.body ?? articleData?.raw_text ?? null;
  const detailPath =
    node.type === "note"
      ? `/notes/${node.id}`
      : node.type === "article"
        ? `/articles/${node.id}`
        : null;

  return (
    <div className="w-96 border-l border-border bg-card flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: NODE_COLORS[node.type] }}
          />
          <span className="text-xs font-medium uppercase text-muted-foreground">
            {node.type}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-secondary text-muted-foreground"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <h2 className="text-lg font-semibold leading-tight">{title}</h2>

        {isLoading && (
          <p className="text-sm text-muted-foreground">Loading...</p>
        )}

        {noteData && (
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap gap-1">
              {noteData.tags?.map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded bg-secondary text-xs"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="text-muted-foreground">
              <span className="capitalize">{noteData.status}</span>
              {noteData.source_type && <> &middot; {noteData.source_type}</>}
            </div>
          </div>
        )}

        {articleData && (
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap gap-1">
              {articleData.tags?.map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded bg-secondary text-xs"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="text-muted-foreground">
              <span className="capitalize">{articleData.status}</span>
              {articleData.source_type && (
                <> &middot; {articleData.source_type}</>
              )}
              {articleData.note_count > 0 && (
                <> &middot; {articleData.note_count} notes</>
              )}
            </div>
          </div>
        )}

        {body && (
          <div className="border-t border-border pt-3">
            <MarkdownRenderer className="prose prose-sm dark:prose-invert max-w-none">
              {body}
            </MarkdownRenderer>
          </div>
        )}

        {(node.type === "entity" || node.type === "topic") && (
          <p className="text-sm text-muted-foreground italic">{node.label}</p>
        )}
      </div>
      {detailPath && (
        <div className="p-4 border-t border-border">
          <Link
            to={detailPath}
            className="block w-full text-center text-sm font-medium px-3 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Open full page
          </Link>
        </div>
      )}
    </div>
  );
}

export default function GraphPage() {
  const { data, isLoading, error } = useGraphData();
  const graphRef = useRef<any>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [showEntities, setShowEntities] = useState(true);
  const [showTopics, setShowTopics] = useState(true);
  const [showArticles, setShowArticles] = useState(true);
  const [highlightDepth, setHighlightDepth] = useState(2);

  // Build adjacency map from all links (before filtering)
  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    if (!data) return map;
    for (const link of data.links) {
      const s = getId(link.source);
      const t = getId(link.target);
      if (!map.has(s)) map.set(s, new Set());
      if (!map.has(t)) map.set(t, new Set());
      map.get(s)!.add(t);
      map.get(t)!.add(s);
    }
    return map;
  }, [data]);

  // Compute highlighted node IDs based on selection
  const highlightedIds = useMemo(() => {
    if (!selectedNode) return null;
    return getNeighborIds(selectedNode.id, adjacency, highlightDepth);
  }, [selectedNode, adjacency, highlightDepth]);

  const filteredData = useMemo(() => {
    if (!data) return { nodes: [], links: [] };
    const hiddenTypes = new Set<string>();
    if (!showEntities) hiddenTypes.add("entity");
    if (!showTopics) hiddenTypes.add("topic");
    if (!showArticles) hiddenTypes.add("article");

    const visibleNodes = data.nodes.filter((n) => !hiddenTypes.has(n.type));
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const visibleLinks = data.links.filter(
      (l) =>
        visibleIds.has(getId(l.source)) && visibleIds.has(getId(l.target))
    );
    return { nodes: visibleNodes, links: visibleLinks };
  }, [data, showEntities, showTopics, showArticles]);

  // Compute node degrees from visible links
  const degreeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const link of filteredData.links) {
      const s = getId(link.source);
      const t = getId(link.target);
      map.set(s, (map.get(s) || 0) + 1);
      map.set(t, (map.get(t) || 0) + 1);
    }
    return map;
  }, [filteredData]);

  // Track previous selection to distinguish first-select vs switch
  const prevSelectedRef = useRef<GraphNode | null>(null);
  const clickedPosRef = useRef<{ x: number; y: number } | null>(null);

  // Set degree-aware default forces
  useEffect(() => {
    const fg = graphRef.current;
    if (!fg || selectedNode) return;

    const linkForce = fg.d3Force("link");
    if (linkForce) {
      linkForce.distance((link: any) => {
        const s = getId(link.source);
        const t = getId(link.target);
        const maxDeg = Math.max(degreeMap.get(s) || 1, degreeMap.get(t) || 1);
        return 30 * Math.sqrt(maxDeg);
      });
    }

    const chargeForce = fg.d3Force("charge");
    if (chargeForce) {
      chargeForce.strength((node: any) => {
        const deg = degreeMap.get(node.id) || 1;
        return -30 * Math.sqrt(deg);
      });
    }

    fg.d3Force(
      "collide",
      forceCollide((node: any) => (NODE_SIZES[node.type] || 5) + 2)
    );

    fg.d3ReheatSimulation();
  }, [degreeMap, selectedNode]);

  const handleNodeClick = useCallback((node: any) => {
    clickedPosRef.current = { x: node.x, y: node.y };
    setSelectedNode((prev) =>
      prev && prev.id === node.id ? null : (node as GraphNode)
    );
  }, []);

  // Zoom & force adjustments when selection changes
  useEffect(() => {
    const fg = graphRef.current;
    if (!fg) return;

    const hadPrevSelection = prevSelectedRef.current !== null;
    prevSelectedRef.current = selectedNode;

    if (highlightedIds && selectedNode) {
      // Tighten link distances for highlighted edges, push non-highlighted far apart
      const linkForce = fg.d3Force("link");
      if (linkForce) {
        linkForce.distance((link: any) => {
          const s = getId(link.source);
          const t = getId(link.target);
          return highlightedIds.has(s) && highlightedIds.has(t) ? 30 : 300;
        });
      }

      // Stronger charge to pull highlighted nodes closer, scaled by degree
      const chargeForce = fg.d3Force("charge");
      if (chargeForce) {
        chargeForce.strength((node: any) => {
          if (!highlightedIds.has(node.id)) return -10;
          const deg = degreeMap.get(node.id) || 1;
          return -50 * Math.sqrt(deg);
        });
      }

      // Reheat simulation so nodes re-settle with new forces
      fg.d3ReheatSimulation();

      if (hadPrevSelection && clickedPosRef.current) {
        // Switching nodes: pan to the new node, keep zoom level
        const pos = clickedPosRef.current;
        const t = setTimeout(() => {
          fg.centerAt(pos.x, pos.y, 400);
        }, 50);
        return () => clearTimeout(t);
      } else {
        // First selection: zoom to fit the neighborhood
        const ids = highlightedIds;
        const t = setTimeout(() => {
          fg.zoomToFit(400, 60, (node: any) => ids.has(node.id));
        }, 50);
        return () => clearTimeout(t);
      }
    } else if (hadPrevSelection) {
      // Deselected — restore degree-aware defaults and zoom out
      const linkForce = fg.d3Force("link");
      if (linkForce) {
        linkForce.distance((link: any) => {
          const s = getId(link.source);
          const t = getId(link.target);
          const maxDeg = Math.max(degreeMap.get(s) || 1, degreeMap.get(t) || 1);
          return 30 * Math.sqrt(maxDeg);
        });
      }
      const chargeForce = fg.d3Force("charge");
      if (chargeForce) {
        chargeForce.strength((node: any) => {
          const deg = degreeMap.get(node.id) || 1;
          return -30 * Math.sqrt(deg);
        });
      }
      fg.d3ReheatSimulation();

      const t = setTimeout(() => {
        fg.zoomToFit(400, 40);
      }, 50);
      return () => clearTimeout(t);
    }
  }, [highlightedIds, selectedNode, degreeMap]);

  const paintNode = useCallback(
    (node: any, ctx: CanvasRenderingContext2D) => {
      const size = NODE_SIZES[node.type] || 5;
      const isHighlighted = !highlightedIds || highlightedIds.has(node.id);
      const isSelected = selectedNode?.id === node.id;

      // Hide unrelated nodes entirely when a node is selected
      if (!isHighlighted) return;

      // Glow ring for selected node
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, size + 3, 0, 2 * Math.PI);
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, size, 0, 2 * Math.PI);
      ctx.fillStyle = NODE_COLORS[node.type] || "#6b7280";
      ctx.fill();

      if (node.type === "note" || node.type === "article") {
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
    [highlightedIds, selectedNode]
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

  const linkColor = useCallback(
    (link: any) => {
      if (!highlightedIds) return "rgba(156,163,175,0.3)";
      const s = getId(link.source);
      const t = getId(link.target);
      if (highlightedIds.has(s) && highlightedIds.has(t)) {
        return "rgba(156,163,175,0.5)";
      }
      return "rgba(0,0,0,0)";
    },
    [highlightedIds]
  );

  const linkWidth = useCallback(
    (link: any) => {
      if (!highlightedIds) return 1;
      const s = getId(link.source);
      const t = getId(link.target);
      return highlightedIds.has(s) && highlightedIds.has(t) ? 1.5 : 0;
    },
    [highlightedIds]
  );

  const entityCount =
    data?.nodes.filter((n) => n.type === "entity").length ?? 0;
  const topicCount =
    data?.nodes.filter((n) => n.type === "topic").length ?? 0;
  const noteCount =
    data?.nodes.filter((n) => n.type === "note").length ?? 0;
  const articleCount =
    data?.nodes.filter((n) => n.type === "article").length ?? 0;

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
    <div className="flex h-full">
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Knowledge Graph
            </h1>
            <p className="text-muted-foreground">
              {articleCount} articles, {noteCount} notes, {entityCount}{" "}
              entities, {topicCount} topics
            </p>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showArticles}
                onChange={(e) => setShowArticles(e.target.checked)}
                className="rounded"
              />
              Articles ({articleCount})
            </label>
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
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Depth
              <input
                type="range"
                min={1}
                max={5}
                value={highlightDepth}
                onChange={(e) => setHighlightDepth(Number(e.target.value))}
                className="w-20"
              />
              <span className="w-4 text-center">{highlightDepth}</span>
            </label>
          </div>
        </div>

        {hoveredNode && (
          <div
            className={`absolute top-20 bg-card border rounded-md p-3 shadow-lg z-10 text-sm ${
              selectedNode ? "left-4" : "right-8"
            }`}
          >
            <div className="font-medium">{hoveredNode.label}</div>
            <div className="text-muted-foreground capitalize">
              {hoveredNode.type}
            </div>
          </div>
        )}

        <div className="flex-1 border rounded-lg overflow-hidden bg-background">
          <ForceGraph2D
            ref={graphRef}
            graphData={filteredData}
            nodeId="id"
            nodeCanvasObject={paintNode}
            nodePointerAreaPaint={paintNodeArea}
            linkColor={linkColor}
            linkWidth={linkWidth}
            onNodeClick={handleNodeClick}
            onNodeHover={(node: any) =>
              setHoveredNode(node as GraphNode | null)
            }
            cooldownTicks={100}
            enableZoomInteraction={true}
            enablePanInteraction={true}
          />
        </div>

        <div className="flex items-center gap-6 mt-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-purple-500 inline-block" />{" "}
            Articles
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />{" "}
            Notes
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />{" "}
            Entities
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />{" "}
            Topics
          </span>
        </div>
      </div>

      {selectedNode && (
        <NodeDetailPanel
          node={selectedNode}
          onClose={() => setSelectedNode(null)}
        />
      )}
    </div>
  );
}
