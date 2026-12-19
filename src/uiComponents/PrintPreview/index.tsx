import { useRef } from "react";
import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { Panel, type RecordsProps } from "../../shared/records/Panel";

export interface PrintPreviewItem {
  id: string;
  name: string;
  amount: number;
}
export interface PrintPreviewProps extends RecordsProps<PrintPreviewItem> {
  header?: string;
  footer?: string;
  landscape?: boolean;
  size?: number;
}
export function PrintPreview(props: PrintPreviewProps) {
  const {
    header = "青禾商贸 · 月度清单",
    footer = "复核人 ______________",
    landscape = false,
    size = 6,
    emptyText = "暂无可打印的记录",
  } = props;
  const sheets = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  function print() {
    const doc = frame.current?.contentDocument;
    if (!doc || !sheets.current) return;
    const style = doc.createElement("style");
    style.textContent =
      "@page{size:A4 " +
      (landscape ? "landscape" : "portrait") +
      ";margin:12mm} body{margin:0;color:black;font:12pt sans-serif;overflow-wrap:anywhere} article+article{break-before:page} table{width:100%;border-collapse:collapse;table-layout:fixed} th,td{text-align:left;border-bottom:1px solid #bbb;padding:6px} tr{break-inside:avoid}";
    doc.head.replaceChildren(style);
    doc.body.replaceChildren(...Array.from(sheets.current.children, (n) => n.cloneNode(true)));
    doc.defaultView?.print();
  }
  return (
    <Panel<PrintPreviewItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.id === "string" && typeof item.name === "string" && Number.isFinite(item.amount)
      }
    >
      {({ rows }) => {
        const limit = Math.max(1, Math.floor(size));
        const count = Math.ceil(rows.length / limit);
        return (
          <>
            <div className="rc-row">
              A4 · {landscape ? "横向" : "纵向"} · {count} 页
              <button type="button" className="rc-primary" onClick={print}>
                打印单据
              </button>
            </div>
            <iframe
              title="单据打印区域"
              ref={frame}
              style={{ position: "fixed", width: 0, height: 0, border: 0 }}
            />
            <div ref={sheets} className="rc-stack">
              {Array.from({ length: count }, (_, i) => (
                <article
                  key={i}
                  className="rc-box"
                  style={{
                    background: "white",
                    color: "#202c40",
                    aspectRatio: landscape ? "297/210" : "210/297",
                    width: "100%",
                    maxWidth: landscape ? 960 : 690,
                    marginInline: "auto",
                    fontSize: "clamp(11px,2.8cqi,16px)",
                  }}
                >
                  <h2>{header}</h2>
                  <table style={{ tableLayout: "fixed" }}>
                    <thead>
                      <tr>
                        <th>单号</th>
                        <th>项目</th>
                        <th>金额</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(i * limit, (i + 1) * limit).map((r) => (
                        <tr key={r.id}>
                          <td>{r.id}</td>
                          <td>{r.name}</td>
                          <td>{formatCurrency(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p style={{ marginTop: "1em" }}>
                    {footer} · {i + 1} / {count}
                  </p>
                </article>
              ))}
            </div>
          </>
        );
      }}
    </Panel>
  );
}
