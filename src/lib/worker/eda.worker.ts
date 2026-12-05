/// <reference lib="webworker" />

import { aggregateRows } from "@/lib/eda/aggregate";
import { correlationMatrix } from "@/lib/eda/correlation";
import { numericStats, categoricalStats } from "@/lib/eda/stats";
import type { WorkerRequest, WorkerResponse } from "./protocol";

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.kind === "analyze") {
      const { rows, numericColumns, categoricalColumns } = msg.payload;
      const result = {
        numericStats: numericColumns.map((c) => numericStats(rows, c)),
        categoricalStats: categoricalColumns.map((c) => categoricalStats(rows, c)),
        correlation: correlationMatrix(rows, numericColumns),
      };
      const response: WorkerResponse = { id: msg.id, ok: true, kind: "analyze", result };
      ctx.postMessage(response);
      return;
    }

    if (msg.kind === "aggregate") {
      const result = aggregateRows(msg.payload.rows, msg.payload.request);
      const response: WorkerResponse = { id: msg.id, ok: true, kind: "aggregate", result };
      ctx.postMessage(response);
      return;
    }

    const _exhaustive: never = msg;
    throw new Error(`Unknown worker message: ${JSON.stringify(_exhaustive)}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Worker error";
    const response: WorkerResponse = { id: (msg as { id: number }).id ?? -1, ok: false, error: message };
    ctx.postMessage(response);
  }
};

export {};
