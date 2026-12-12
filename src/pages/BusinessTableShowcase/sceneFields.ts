import type { BusinessTableProps, TableField, TableRecord } from "../../uiComponents/BusinessTable/types";
import type { CommonIconName } from "../../uiComponents/CommonIcon";

export interface Scene {
  label: string;
  brand: string;
  area: string;
  description: string;
  icon: CommonIconName;
  accent: string;
  title: string;
  noun: string;
  scopeKey: string;
  fields: TableField[];
  rows: TableRecord[];
  batchAction: NonNullable<BusinessTableProps["batchAction"]>;
  validate?: BusinessTableProps["validate"];
}

export function textAttachment(name: string, content: string) {
  const file = new File([content], name, { type: "text/plain;charset=utf-8" });
  return { name, size: file.size, file };
}

export function id(label: string): TableField {
  return { key: "id", label, type: "text", readonly: true, required: true };
}
export function text(key: string, label: string, required = true): TableField {
  return { key, label, type: "text", required };
}
export function date(label: string): TableField {
  return { key: "time", label, type: "date", required: true };
}
export function choice(key: string, label: string, options: string[]): TableField {
  return { key, label, type: "select", options, required: true };
}
export function quantity(key: string, label: string, min: number, max = 1e9): TableField {
  return { key, label, type: "number", required: true, integer: true, min, max };
}
