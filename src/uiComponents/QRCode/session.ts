import { z } from "zod";

export type QRSessionConfig =
  | { kind: "ticket"; title: string; organizer?: string; date: string; venue: string; category: string; tip: string; gate: string }
  | { kind: "payment"; title: string; amount: number; method: string; seconds: number }
  | { kind: "login"; title: string; seconds: number };

export const qrSnapshotSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["ready", "scanned", "done", "cancelled", "expired", "failed", "blocked", "unknown", "empty"]),
  value: z.string().optional(),
  message: z.string().optional(),
  expiresAt: z.number().finite().optional(),
}).refine(data => data.status !== "ready" || !!data.value?.trim());

export type QRSnapshot = z.infer<typeof qrSnapshotSchema>;
export type QRAction = "load" | "refresh" | "scan" | "confirm" | "cancel" | "check";
export interface QRRequest {
  action: QRAction;
  kind: QRSessionConfig["kind"];
  id?: string;
  operationId: string;
}
export type QRSource = (request: QRRequest, signal: AbortSignal) => Promise<QRSnapshot>;
