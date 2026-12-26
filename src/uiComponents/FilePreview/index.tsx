import { useState, useEffect } from "react";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface FilePreviewItem {
  name: string;
  text?: string;
  url?: string;
}
export interface FilePreviewProps extends RecordsProps<FilePreviewItem> {
  height?: number;
  pickable?: boolean;
}
export function FilePreview(props: FilePreviewProps) {
  return <FilePreviewView key={useRecordScopeKey(props)} {...props} />;
}

function FilePreviewView(props: FilePreviewProps) {
  const { height = 340, pickable = true, emptyText = "暂无预览文件" } = props;
  const [index, select] = useState(0);
  const [local, setLocal] = useState<FilePreviewItem>();
  const [table, setTable] = useState<string[][]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, retry] = useState(0);
  useEffect(() => {
    const url = local?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [local]);
  async function pick(file: File) {
    setBusy(true);
    setTable(undefined);
    setError("");
    setLocal({ name: file.name });
    try {
      if (!file.size) throw new Error("文件为空");
      if (/\.xlsx$/i.test(file.name)) {
        if (file.size > 10 * 1024 ** 2) throw new Error("表格超过 10 MB");
        const { Workbook } = await import("exceljs");
        const book = new Workbook();
        await book.xlsx.load(await file.arrayBuffer());
        const sheet = book.worksheets[0];
        if (!sheet?.rowCount) throw new Error("工作表为空");
        setTable(
          Array.from({ length: Math.min(sheet.rowCount, 100) }, (_, i) =>
            Array.from(
              { length: Math.min(sheet.columnCount, 30) },
              (_, j) => sheet.getCell(i + 1, j + 1).text,
            ),
          ),
        );
      } else if (/\.(txt|json|md|csv)$/i.test(file.name)) {
        setLocal({ name: file.name, text: await file.slice(0, 200000).text() });
      } else setLocal({ name: file.name, url: URL.createObjectURL(file) });
    } catch {
      setError("预览失败，请检查文件是否为空、已损坏或超过大小限制");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel<FilePreviewItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.name === "string" &&
        (item.text === undefined || typeof item.text === "string") &&
        (item.url === undefined || !!resolveHttpUrl(item.url)) &&
        (item.text !== undefined || !!item.url)
      }
      allowEmpty
      hideEmpty={!!local}
    >
      {({ rows }) => {
        const item = local ?? rows[index] ?? rows[0];
        const fail = () => setError("资源加载失败");
        return (
          <>
            <div className="rc-row">
              {rows.map((f, i) => (
                <button
                  type="button"
                  disabled={busy}
                  key={i}
                  aria-pressed={!local && index === i}
                  onClick={() => {
                    select(i);
                    setLocal(undefined);
                    setTable(undefined);
                    setError("");
                  }}
                >
                  {f.name}
                </button>
              ))}
            </div>
            {pickable && (
              <label>
                打开本地文件{" "}
                <input
                  type="file"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void pick(f);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
            {item && (
              <div className="rc-scroll rc-box" style={{ maxHeight: height }} key={revision + item.name}>
                {busy ? (
                  "正在解析…"
                ) : error ? (
                  <div role="alert">
                    {error}
                    {item.url && (
                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          retry((n) => n + 1);
                        }}
                      >
                        重试
                      </button>
                    )}
                  </div>
                ) : table ? (
                  <>
                    <small>第一张工作表 · 最多 100 行 × 30 列</small>
                    <table>
                      <tbody>
                        {table.map((row, i) => (
                          <tr key={i}>
                            {row.map((v, j) => (
                              <td key={j}>{v}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                ) : item.text !== undefined ? (
                  <pre style={{ whiteSpace: "pre-wrap" }}>{item.text || "暂无文本"}</pre>
                ) : /\.(png|webp|jpg|jpeg|gif)$/i.test(item.name) ? (
                  <img src={item.url} alt={item.name} onError={fail} />
                ) : /\.(mp4|webm)$/i.test(item.name) ? (
                  <video controls src={item.url} onError={fail} />
                ) : /\.(mp3|wav)$/i.test(item.name) ? (
                  <audio controls src={item.url} onError={fail} />
                ) : /\.pdf$/i.test(item.name) ? (
                  <object type="application/pdf" data={item.url} width="100%" height={height - 40}>
                    当前设备无法预览 PDF
                  </object>
                ) : (
                  "当前格式不支持在线预览"
                )}
              </div>
            )}
            {item?.url && (
              <a download={item.name} href={item.url} target="_blank" rel="noreferrer">
                下载 {item.name}
              </a>
            )}
          </>
        );
      }}
    </Panel>
  );
}
