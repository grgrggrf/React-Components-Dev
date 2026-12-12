import { Watermark, type WatermarkProps } from "../../uiComponents/Watermark";

export function DeliveryNote({
  scope,
  mark,
}: {
  scope: "document" | "details";
  mark: WatermarkProps;
}) {
  const rule = "1px solid var(--app-border,#ccd9ce)";
  const row = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap" as const,
  };
  return (
    <Watermark
      {...mark}
      enabled={mark.enabled !== false && scope === "document"}
      style={{
        background: "var(--app-surface,Canvas)",
        color: "var(--app-text,CanvasText)",
        border: rule,
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <article style={{ padding: "clamp(14px,3vw,26px)" }}>
        <header
          style={{
            ...row,
            paddingBottom: 12,
            borderBottom: "2px solid #42745c",
          }}
        >
          <strong>岚川造物</strong>
          <small>交付单 / LC-024</small>
        </header>
        <div style={{ margin: "24px 0" }}>
          <small>产品设计组</small>
          <h2
            style={{
              font: "600 clamp(22px,4vw,33px)/1.5 Georgia,SimSun,serif",
            }}
          >
            样品交付清单
          </h2>
          <p>春季系列第二轮打样，请逐项核对后签收。</p>
        </div>
        <Watermark
          {...mark}
          enabled={mark.enabled !== false && scope === "details"}
        >
          <h3
            style={{ borderTop: rule, padding: "12px 0 8px", fontWeight: 600 }}
          >
            交付明细
          </h3>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
            }}
          >
            <thead>
              <tr>
                {["品项", "数量", "签收"].map((h) => (
                  <th
                    key={h}
                    style={{
                      background: "var(--app-elevated,#eaf0eb)",
                      color: "var(--app-text,#243832)",
                      padding: "7px 6px",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["云釉杯 · 月白", "6 件"],
                ["折页灯 · 雾银", "2 盏"],
                ["山纹毯 · 苔绿", "3 条"],
              ].map(([name, count]) => (
                <tr key={name} style={{ borderBottom: rule }}>
                  <td style={{ padding: "9px 6px" }}>{name}</td>
                  <td>{count}</td>
                  <td>
                    <input type="checkbox" aria-label={"签收" + name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Watermark>
        <footer style={{ ...row, marginTop: 22, fontSize: 12 }}>
          <span>经办人　林栀</span>
          <span>文件版本　V2.1</span>
        </footer>
      </article>
    </Watermark>
  );
}
