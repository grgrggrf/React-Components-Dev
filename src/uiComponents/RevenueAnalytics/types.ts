import type { ReactNode } from "react";

/** 单个部门、产品、月份唯一，金额单位为人民币元。null 表示未上报。 */
export interface RevenueRecord {
  month: string;
  department: string;
  product: string;
  revenue: number | null;
  target?: number | null;
}

export type RevenueSource = (signal: AbortSignal) => Promise<readonly RevenueRecord[]>;
export type RevenueFormat = "xlsx" | "pdf" | "png" | "csv";

export interface RevenueView {
  /** YYYY、YYYYH1/H2 或 YYYYQ1…Q4 */
  range: string;
  department: string;
  product: string;
  grain: "month" | "quarter";
  comparison: "yoy" | "previous";
  chart: "mix" | "bars" | "lines";
  split: "department" | "product" | "time";
  /** 检视期的首月 YYYY-MM */
  point: string;
}

export interface RevenueAppearance {
  accent?: string;
  curve?: string;
  theme?: "auto" | "light" | "dark";
  height?: number;
  radius?: number;
  smooth?: boolean;
  numbers?: boolean;
  metrics?: boolean;
  composition?: boolean;
}

export interface RevenueAnalyticsProps extends RevenueAppearance {
  title?: string;
  badge?: string;
  records?: readonly RevenueRecord[];
  source?: RevenueSource;
  timeoutMs?: number;
  defaultView?: Partial<RevenueView>;
  view?: RevenueView;
  onViewChange?: (view: RevenueView) => void;
  formats?: readonly RevenueFormat[];
  fileName?: string;
  watermark?: string;
  /** 可选的业务导出检查，抛错会阻止下载。 */
  beforeExport?: (format: RevenueFormat, view: RevenueView, signal: AbortSignal) => Promise<void>;
  actions?: ReactNode;
  emptyText?: string;
}
