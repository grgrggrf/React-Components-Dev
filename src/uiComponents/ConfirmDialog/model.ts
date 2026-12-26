import type { ReactNode } from "react";

export type ConfirmGate =
  | { type: "none" }
  | { type: "check"; label: ReactNode }
  | { type: "phrase"; phrase: string; label?: ReactNode }
  | { type: "reason"; minimum?: number; label?: ReactNode; suggestions?: { value: string; label: ReactNode }[] }
  | { type: "wait"; seconds: number };

export interface ConfirmOperation {
  operationId: string;
  reason?: string;
}
export interface ConfirmRequest extends ConfirmOperation {
  signal: AbortSignal;
}
export type ConfirmResult =
  | { status: "success" }
  | { status: "failed"; message: string }
  | { status: "unknown"; message?: string };

export type ConfirmPhase = "idle" | "submitting" | "checking" | "failed" | "unknown" | "success";
export type ConfirmHandler = (request: ConfirmRequest) => ConfirmResult | Promise<ConfirmResult>;

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  confirmText?: ReactNode;
  cancelText?: ReactNode;
  submittingText?: ReactNode;
  retryText?: ReactNode;
  failureTitle?: ReactNode;
  extraAction?: { label: ReactNode; onClick: () => void };
  closeIcon?: ReactNode;
  gate?: ConfirmGate;
  /** 操作范围变化时重置已勾选的确认声明和校验输入。 */
  scopeKey?: string | number;
  disabled?: boolean;
  layout?: "center" | "sheet";
  primaryFirst?: boolean;
  theme?: "light" | "dark" | "auto";
  accent?: string;
  width?: number;
  radius?: number;
  roundIcon?: boolean;
  showClose?: boolean;
  mask?: boolean;
  maskClosable?: boolean;
  inline?: boolean;
  timeoutMs?: number;
  onConfirm: ConfirmHandler;
  onCheck?: ConfirmHandler;
  onSuccess: (operation: ConfirmOperation) => void;
  onCancel: (unresolved?: ConfirmOperation) => void;
  onPhaseChange?: (phase: ConfirmPhase) => void;
}

export function reasonMinimum(minimum = 4) {
  return Number.isFinite(minimum) ? Math.max(1, Math.min(120, Math.ceil(minimum))) : 4;
}

export function waitSeconds(gate?: ConfirmGate) {
  return gate?.type === "wait" && Number.isFinite(gate.seconds) ? Math.max(1, Math.ceil(gate.seconds)) : 0;
}

export function gateReady(gate: ConfirmGate | undefined, input: string, checked: boolean, remaining: number) {
  switch (gate?.type) {
    case "check": return checked;
    case "phrase": return !!gate.phrase.trim() && input.trim() === gate.phrase.trim();
    case "reason": return Array.from(input.trim()).length >= reasonMinimum(gate.minimum) && input.length <= 120;
    case "wait": return waitSeconds(gate) > 0 && remaining === 0;
    default: return true;
  }
}

// 只有业务端明确返回未执行才可再写。断网、解析错误或异常响应均不能证明写入失败。
export function normalizeResult(value: unknown): ConfirmResult {
  if (value && typeof value === "object" && "status" in value) {
    if (value.status === "success") return { status: "success" };
    const message = "message" in value && typeof value.message === "string" ? value.message.trim() : "";
    if (value.status === "failed") return { status: "failed", message: message || "操作未执行，请重试。" };
    if (value.status === "unknown" && message) return { status: "unknown", message };
  }
  return { status: "unknown" };
}
