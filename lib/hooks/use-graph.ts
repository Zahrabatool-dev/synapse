"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export interface GraphNode {
  id: string;
  data: { label: string };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

async function loadGraph(): Promise<{
  nodes: GraphNode[];
  edges: GraphEdge[];
}> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    throw new Error("You appear to be signed out. Please sign in again.");
  }
  let res: Response;
  try {
    res = await fetch("/api/graph", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
  } catch {
    throw new Error(
      "Could not load your graph. Check your connection and try again."
    );
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Could not load your graph. Please try again.");
  }
  const data = await res.json();
  return {
    nodes: Array.isArray(data.nodes) ? data.nodes : [],
    edges: Array.isArray(data.edges) ? data.edges : [],
  };
}

export function useGraph() {
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeq = useRef(0);

  const fetchGraph = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const data = await loadGraph();
      if (seq !== requestSeq.current) return;
      setNodes(data.nodes);
      setEdges(data.edges);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(
        err instanceof Error
          ? err.message
          : "Could not load your graph. Please try again."
      );
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const seq = ++requestSeq.current;
    loadGraph()
      .then((data) => {
        if (cancelled || seq !== requestSeq.current) return;
        setNodes(data.nodes);
        setEdges(data.edges);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || seq !== requestSeq.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load your graph. Please try again."
        );
      })
      .finally(() => {
        if (!cancelled && seq === requestSeq.current) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { nodes, edges, loading, error, refetch: fetchGraph, retry: fetchGraph };
}
