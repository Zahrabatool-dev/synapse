"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
} from "reactflow";
import "reactflow/dist/style.css";
import { Loader2, RotateCcw } from "lucide-react";
import { GraphDoodle } from "@/components/shared/doodles";
import { useGraph } from "@/lib/hooks/use-graph";

// Soft sticky fills with a stronger matching stroke: violet, teal, amber, coral, blue.
const NODE_FILLS = [
  "var(--sticky-purple)",
  "var(--sticky-teal)",
  "var(--sticky-yellow)",
  "var(--sticky-coral)",
  "var(--sticky-blue)",
];
const NODE_STROKES = ["#6C2BD9", "#0E9594", "#D97706", "#E4572E", "#2563EB"];

export default function GraphPage() {
  const router = useRouter();
  const { nodes: rawNodes, edges: rawEdges, loading, error, retry } = useGraph();

  const { flowNodes, flowEdges } = useMemo(() => {
    const connectedIds = new Set<string>();
    rawEdges.forEach((e) => {
      connectedIds.add(e.source);
      connectedIds.add(e.target);
    });

    // Connected notes pehle center ke paas, isolated notes bahar ki taraf
    const connected = rawNodes.filter((n) => connectedIds.has(n.id));
    const isolated = rawNodes.filter((n) => !connectedIds.has(n.id));
    const ordered = [...connected, ...isolated];

    const innerRadius = 180;
    const outerRadius = 420;

    const flowNodes: Node[] = ordered.map((n, i) => {
      const isConnected = connectedIds.has(n.id);
      const group = isConnected ? connected : isolated;
      const indexInGroup = group.findIndex((g) => g.id === n.id);
      const angleStep = (2 * Math.PI) / Math.max(group.length, 1);
      const radius = isConnected ? innerRadius : outerRadius;
      const centerOffset = isConnected ? 0 : Math.PI / 6;

      return {
        id: n.id,
        position: {
          x:
            500 +
            radius * Math.cos(indexInGroup * angleStep + centerOffset),
          y:
            350 +
            radius * Math.sin(indexInGroup * angleStep + centerOffset),
        },
        data: { label: n.data.label || "Untitled" },
        style: {
          background: NODE_FILLS[i % NODE_FILLS.length],
          color: "#26233A",
          border: `1.5px solid ${NODE_STROKES[i % NODE_STROKES.length]}`,
          borderRadius: "14px",
          padding: "8px 14px",
          fontSize: "13px",
          fontWeight: isConnected ? 600 : 500,
          boxShadow: "0 2px 8px rgba(38, 35, 58, 0.08)",
        },
      };
    });

    const flowEdges: Edge[] = rawEdges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      animated: true,
      style: { stroke: "#6C2BD9", strokeWidth: 2, opacity: 0.55 },
    }));

    return { flowNodes, flowEdges };
  }, [rawNodes, rawEdges]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error && rawNodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-sticky-coral/40 px-6 py-24 text-center shadow-sm">
        <GraphDoodle className="mb-4 h-20 w-20 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">
          Could not load your graph
        </h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => void retry()}
          className="mt-6 flex items-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
        >
          <RotateCcw className="h-4 w-4" />
          Try again
        </button>
      </div>
    );
  }

  if (rawNodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background px-6 py-24 text-center shadow-sm">
        <GraphDoodle className="mb-4 h-20 w-20 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">
          Your graph is empty
        </h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Link notes together using{" "}
          <code className="rounded-md bg-sticky-yellow px-1.5 py-0.5 text-xs font-semibold text-foreground">
            [[note title]]
          </code>{" "}
          inside the editor, and they&apos;ll show up here as a friendly map of connections.
        </p>
      </div>
    );
  }

  const connectedCount = new Set(
    rawEdges.flatMap((e) => [e.source, e.target])
  ).size;

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <GraphDoodle className="h-11 w-11 shrink-0 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Knowledge Graph
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {rawNodes.length} notes · {rawEdges.length} connections ·{" "}
            {connectedCount} linked
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sticky-coral px-5 py-4">
          <p className="text-sm font-semibold text-foreground">
            Refresh failed, showing the graph already loaded. {error}
          </p>
          <button
            onClick={() => void retry()}
            className="flex items-center gap-2 rounded-xl btn-glossy px-4 py-2 text-sm font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
        </div>
      )}

      <div className="h-[70vh] w-full overflow-hidden rounded-2xl border border-black/5 bg-background shadow-sm">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          onNodeClick={(_, node) => router.push(`/notes/${node.id}`)}
          fitView
          minZoom={0.3}
          maxZoom={1.5}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="var(--border)" gap={24} size={1} />
          <Controls showInteractive={false} />
          <MiniMap
            maskColor="rgba(38, 35, 58, 0.08)"
            nodeColor="#6C2BD9"
            nodeStrokeWidth={0}
            pannable
            zoomable
          />
        </ReactFlow>
      </div>
    </div>
  );
}