import { useState, useRef } from "react";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface ImageViewerItem {
  name: string;
  url: string;
}
export interface ImageViewerProps extends RecordsProps<ImageViewerItem> {
  height?: number;
  thumbnails?: boolean;
}
export function ImageViewer(props: ImageViewerProps) {
  return <ImageViewerView key={useRecordScopeKey(props)} {...props} />;
}

function ImageViewerView(props: ImageViewerProps) {
  const { height = 360, thumbnails = true, emptyText = "暂无可查看的图片" } = props;
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [angle, rotate] = useState(0);
  const [offset, move] = useState([0, 0]);
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [fullscreen, setFull] = useState(false);
  const points = useRef(new Map<number, number[]>());
  function zoom(delta: number) {
    setScale((s) => Math.min(5, Math.max(0.5, s + delta)));
  }
  function show(i: number) {
    setIndex(i);
    setScale(1);
    rotate(0);
    move([0, 0]);
    fail(false);
  }
  return (
    <Panel<ImageViewerItem>
      {...props}
      emptyText={emptyText}
      validate={(item) => typeof item.name === "string" && !!resolveHttpUrl(item.url)}
    >
      {({ rows }) => {
        const current = index % rows.length;
        const item = rows[current];
        return (
          <div
            className="rc-stack"
            style={
              fullscreen
                ? {
                    position: "fixed",
                    inset: 0,
                    zIndex: 1500,
                    padding: 12,
                    background: "Canvas",
                    color: "CanvasText",
                    overflow: "auto",
                  }
                : undefined
            }
            onKeyDown={(e) => {
              if (e.key === "Escape") setFull(false);
            }}
          >
            <div className="rc-row">
              <button type="button" onClick={() => show((current - 1 + rows.length) % rows.length)}>
                上一张
              </button>
              <strong>
                {current + 1} / {rows.length} · {item.name}
              </strong>
              <button type="button" onClick={() => show((current + 1) % rows.length)}>
                下一张
              </button>
              <button type="button" onClick={() => setFull(!fullscreen)}>
                {fullscreen ? "退出全屏" : "全屏"}
              </button>
            </div>
            <div
              style={{
                height: fullscreen ? "65dvh" : height,
                display: "grid",
                placeItems: "center",
                background: "#0c1624",
                borderRadius: 14,
                overflow: "hidden",
                touchAction: "none",
                color: "white",
              }}
              onDoubleClick={() => (scale === 1 ? zoom(1) : show(current))}
              onWheel={(e) => zoom(e.deltaY < 0 ? 0.2 : -0.2)}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                points.current.set(e.pointerId, [e.clientX, e.clientY]);
              }}
              onPointerMove={(e) => {
                const last = points.current.get(e.pointerId);
                if (!last) return;
                const other = [...points.current.entries()].find(([i]) => i !== e.pointerId)?.[1];
                const x = e.clientX,
                  y = e.clientY;
                if (other)
                  zoom(
                    (Math.hypot(x - other[0], y - other[1]) -
                      Math.hypot(last[0] - other[0], last[1] - other[1])) /
                      150,
                  );
                else move(([a, b]) => [a + x - last[0], b + y - last[1]]);
                points.current.set(e.pointerId, [x, y]);
              }}
              onLostPointerCapture={(e) => points.current.delete(e.pointerId)}
            >
              {failed ? (
                <button
                  type="button"
                  onClick={() => {
                    fail(false);
                    retry((n) => n + 1);
                  }}
                >
                  图片加载失败，重试
                </button>
              ) : (
                <img
                  key={item.url + attempt}
                  alt={item.name}
                  src={item.url}
                  draggable={false}
                  onError={() => fail(true)}
                  style={{
                    objectFit: "contain",
                    width: "100%",
                    height: "100%",
                    minHeight: 0,
                    transform:
                      "translate(" +
                      offset[0] +
                      "px," +
                      offset[1] +
                      "px) rotate(" +
                      angle +
                      "deg) scale(" +
                      scale +
                      ")",
                  }}
                />
              )}
            </div>
            <div className="rc-row">
              <button type="button" onClick={() => zoom(-0.25)}>
                缩小
              </button>
              {Math.round(scale * 100)}%
              <button type="button" onClick={() => zoom(0.25)}>
                放大
              </button>
              <button type="button" onClick={() => rotate(angle + 90)}>
                旋转
              </button>
              <button type="button" onClick={() => show(current)}>
                复位
              </button>
              <a href={item.url} target="_blank" rel="noreferrer">
                查看原图 ↗
              </a>
            </div>
            {thumbnails && (
              <div className="rc-row">
                {rows.map((img, i) => (
                  <button type="button" key={i} aria-pressed={i === current} onClick={() => show(i)}>
                    <img width="68" height="44" alt={img.name} src={img.url} />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }}
    </Panel>
  );
}
