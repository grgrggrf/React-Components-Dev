import { fieldValue } from "./model";
import type { TableField, TableRecord } from "./types";

// 只向打印文档写入当前可见的投影值，避免整页打印包含其它记录或工作台参数。
export function printRecord(title: string, fields: TableField[], row: TableRecord) {
  const popup = window.open("", "_blank", "popup,width=720,height=800");
  if (!popup) throw new Error("打印窗口被拦截，请允许弹出窗口后重试");
  popup.opener = null;
  const doc = popup.document;
  doc.title = title + " · " + row.id;
  const heading = doc.createElement("h2");
  heading.textContent = doc.title;
  const table = doc.createElement("table");
  table.style.cssText = "width:100%;border-collapse:collapse;text-align:left";
  for (const field of fields) {
    if (field.hidden) continue;
    const line = table.insertRow();
    for (const text of [field.label, String(fieldValue(row, field))]) {
      const cell = line.insertCell();
      cell.style.cssText = "border:1px solid #ccc;padding:10px;overflow-wrap:anywhere";
      cell.textContent = text || "—";
    }
  }
  doc.body.append(heading, table);
  popup.addEventListener("afterprint", () => popup.close(), { once: true });
  popup.print();
}
