import type { AggregateRequest, AggregateRow, Row } from "@/lib/eda/types";
import type { AnalyzePayload, AnalyzeResult, WorkerRequest, WorkerResponse } from "./protocol";

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<
  number,
  { resolve: (value: unknown) => void; reject: (reason: unknown) => void }
>();

function getWorker(): Worker {
  if (typeof window === "undefined") {
    throw new Error("Web Worker is only available in the browser.");
  }
  if (!worker) {
    worker = new Worker(new URL("./eda.worker.ts", import.meta.url));
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      const entry = pending.get(msg.id);
      if (!entry) return;
      pending.delete(msg.id);
      if (msg.ok) entry.resolve(msg);
      else entry.reject(new Error(msg.error));
    };
    worker.onerror = (event) => {
      const err = new Error(event.message || "Worker error");
      for (const [id, entry] of pending.entries()) {
        entry.reject(err);
        pending.delete(id);
      }
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

function callWorker<T>(request: Omit<WorkerRequest, "id">): Promise<T> {
  const w = getWorker();
  const id = ++seq;
  const payload = { ...request, id } as WorkerRequest;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    w.postMessage(payload);
  });
}

export async function analyzeInWorker(payload: AnalyzePayload): Promise<AnalyzeResult> {
  const res = await callWorker<{ ok: true; kind: "analyze"; result: AnalyzeResult }>({
    kind: "analyze",
    payload,
  } as Omit<WorkerRequest, "id">);
  return (res as unknown as { result: AnalyzeResult }).result;
}

export async function aggregateInWorker(
  rows: Row[],
  request: AggregateRequest,
): Promise<AggregateRow[]> {
  const res = await callWorker<{ ok: true; kind: "aggregate"; result: AggregateRow[] }>({
    kind: "aggregate",
    payload: { rows, request },
  } as Omit<WorkerRequest, "id">);
  return (res as unknown as { result: AggregateRow[] }).result;
}

export function terminateEdaWorker(): void {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  for (const [, entry] of pending.entries()) {
    entry.reject(new Error("Worker terminated"));
  }
  pending.clear();
}
