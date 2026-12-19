import { useState, type MouseEvent, type CSSProperties } from "react";
import { CloseOutlined, HolderOutlined, PlusOutlined } from "@ant-design/icons";
import { LandingPage, type LandingRegion } from "../../uiComponents/ResponsiveLayout";
import { axiosGet } from "../../services/axios";
import { labels, regions, type Selection } from "./studioModel";
import { slots } from "./landingCode";
import { ResizeHandles } from "./ResizeHandles";
import type { Studio } from "./useStudio";
import type { LandingDrag } from "./useLandingDrag";
import s from "./studio.module.css";

function loadData(path: string, signal: AbortSignal) {
  return axiosGet<unknown>(path, undefined, { signal });
}

type Edit = { target: Selection; style: CSSProperties; value: string };
function selectionAt(element: Element, studio: Studio) {
  const zone = element.closest<HTMLElement>("[data-landing-zone]");
  const area = zone?.dataset.landingZone as LandingRegion | undefined;
  if (!area) return;
  const host = element.closest<HTMLElement>("[data-landing-id]");
  const id = host?.dataset.landingId;
  const text = element.closest<HTMLElement>("[data-landing-text], [data-landing-field], [data-landing-widget=table] h2");
  const index = text?.dataset.landingText ?? text?.dataset.landingField;
  const field = index != null ? Number(index) : id && host?.dataset.kind === "hero" ? (studio.slides[id] ?? 0) * 4 : 0;
  return { area, id, field, text, host };
}

export function Canvas({ studio, drag }: { studio: Studio; drag: LandingDrag }) {
  const [edit, setEdit] = useState<Edit>();
  const { published: config, preview, choose, id } = studio;
  function click(e: MouseEvent<HTMLDivElement>) {
    const el = e.target as HTMLElement;
    if (el.closest("[data-edit], [data-landing-controls], [data-tool]")) return;
    e.preventDefault();
    e.stopPropagation();
    const hit = selectionAt(el, studio);
    if (!hit) return;
    const target = { area: hit.area, id: hit.id, field: hit.field };
    choose(target);
    e.currentTarget.focus({ preventScroll: true });
    if (e.detail < 2 || !hit.text || !hit.host) return;
    const entry = hit.id && studio.tree.layers.get(hit.id);
    if (!entry || entry.locked) return;
    const item = entry.item;
    if (item.binding && (item.kind === "cards" ? hit.field >= 2 : (item.binding.field ?? 0) === hit.field &&
        !item.chart && !item.table && !item.product && !item.results && !item.series && !item.progress)) {
      void studio.notice.info("这里显示的是绑定数据，请编辑数据源，或先解除绑定。");
      return;
    }
    const box = hit.text.getBoundingClientRect(), host = hit.host.getBoundingClientRect();
    const bounds = e.currentTarget.getBoundingClientRect();
    const width = Math.min(Math.max(152, box.width + 26), bounds.width - 12);
    const left = Math.max(bounds.left + 6, Math.min(box.left, bounds.right - width - 6));
    setEdit({ target, value: item.texts[hit.field], style: { width, top: box.top - host.top - 3, left: left - host.left } });
  }
  return <div className={s.viewport} data-device={studio.device}>
    {preview ? <LandingPage config={config} slots={slots} loadData={loadData} key={studio.draft.id + "-preview"} /> :
      <div tabIndex={-1} className={s.editor} data-editor="" data-active={!id ? studio.area : undefined}
        onClickCapture={click}
        onPointerDownCapture={e => {
          const target = e.target as HTMLElement;
          if (target.closest("[data-edit], [data-landing-controls], [data-delete], [data-resize]")) return;
          const hit = selectionAt(target, studio);
          if (!hit?.id || studio.tree.layers.get(hit.id)?.locked) return;
          if (e.pointerType === "touch" && !target.closest("[data-grip]")) return;
          if (e.pointerType === "mouse") {
            e.currentTarget.focus({ preventScroll: true });
            e.preventDefault();
          }
          drag.start(e, { from: hit.area, id: hit.id });
        }}>
        <LandingPage config={config} editing slots={slots} onAction={() => {}} collapseSider={false}
          slideIndices={studio.slides} onSlideChange={studio.changeSlide}
          renderEmpty={(area, container) => <div className={s.empty}><PlusOutlined />拖到这里添加到{container ? "容器" : regions[area]}</div>}
          renderBlock={(block, area, body) => <>{body}
            {block.id === id && studio.layer?.locked && <span data-tool="" className={s.locked}>已锁定</span>}
            {block.id === id && !studio.layer?.locked && <span data-tool="" className={s.tools}>
              <ResizeHandles studio={studio} />
              <button type="button" data-grip="" aria-label={"拖动" + labels[block.kind]} onClick={() => choose({ area, id })}>
                <HolderOutlined />{labels[block.kind]}
              </button>
              <button type="button" data-delete="" aria-label={"删除" + labels[block.kind]} aria-keyshortcuts="Delete" onClick={event => {
                event.currentTarget.closest<HTMLElement>("[data-editor]")?.focus({ preventScroll: true });
                studio.remove();
              }}>
                <CloseOutlined />
              </button>
            </span>}
            {edit?.target.id === block.id && <textarea data-edit="" aria-label="就地编辑文字"
              maxLength={block.kind === "text" || block.kind === "code" ? 12000 : 120}
              rows={Math.min(8, edit.value.split("\n").length)}
              style={edit.style} defaultValue={edit.value} autoFocus onFocus={e => e.currentTarget.select()}
              onKeyDown={e => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Escape") { e.currentTarget.value = edit.value; e.currentTarget.blur(); }
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur(); }
              }}
              onBlur={e => { studio.editText(edit.target, e.currentTarget.value); setEdit(undefined); }} />}
          </>} />
      </div>}
  </div>;
}
