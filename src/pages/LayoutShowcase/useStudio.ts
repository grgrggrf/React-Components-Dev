import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePresetScope } from "../../components/WorkbenchPresets/PresetScope";
import { beforeRestore } from "../../components/WorkbenchPresets/store";
import { decodeTemplate } from "./templates";
import { message } from "antd";
import { landingBlocks, landingRegions } from "../../uiComponents/ResponsiveLayout";
import type { LandingBlock, LandingZone, LayoutVariant } from "../../uiComponents/ResponsiveLayout";
import { debounce } from "../../utils/debounce/debounce";
import {
  loadBook, makeDraft, protectedPages, saveBook, type LayerState,
  type Draft, type Frame, type Selection, type Source,
} from "./studioModel";
import { buildTree, changeZone, duplicateLayer, insert, patchLayer, publish, removeLayer, toggleState } from "./studioTree";

export function useStudio() {
  const { path, applied } = usePresetScope();
  const template = applied?.snapshot.params.template;
  const [book, setBook] = useState(() => {
    const book = loadBook();
    if (typeof template !== "string") return book;
    // 与导入模板使用相同校验和 ID 重映射，保护原页面和其他草稿。
    const page = decodeTemplate(template, book.pages);
    return { ...book, current: page.id, pages: [...book.pages, page] };
  });
  const [imported] = useState(() => typeof template === "string" ? book.pages.at(-1) : undefined);
  const lastPage = useRef(new Map<Draft["type"], string>());
  const [practice, setPractice] = useState<Draft>();
  const [preview, setPreview] = useState(false);
  const [device, setDevice] = useState("电脑");
  const [snap, setSnap] = useState(true);
  const [slides, setSlides] = useState<Record<string, number>>({});
  const [help, setHelp] = useState(false);
  const [saved, setSaved] = useState(true);
  const [notice, context] = message.useMessage();
  const last = useRef<{ key: string; stamp: number; past: Frame[] }>({ key: "", stamp: 0, past: [] });
  const writer = useMemo(() => debounce((value: typeof book) => {
    try { saveBook(value); setSaved(true); }
    catch { setSaved(false); }
  }, 350), []);
  useEffect(() => {
    writer(book);
  }, [book, writer]);
  useLayoutEffect(() => {
    // 切换方案会重新读取页面册，必须先落盘尚在防抖窗口内的编辑。
    beforeRestore.set(path, () => saveBook(book));
    return () => { beforeRestore.delete(path); };
  }, [book, path]);
  useEffect(() => {
    const flush = () => writer.flush();
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("pagehide", flush); flush(); };
  }, [writer]);

  const draft = practice ?? book.pages.find(p => p.id === book.current)!;
  const { config, selection } = draft.now;
  // 导入会重排图层 ID。仅改变选区不算编辑，撤销回原配置也应重新命中所收藏的方案。
  const originalPreset = imported?.id === draft.id && imported.now.config === config ? applied?.snapshot : undefined;
  const { area, id } = selection;
  const tree = useMemo(() => buildTree(config), [config]);
  const published = useMemo(() => publish(config, tree), [config, tree]);
  const layer = id ? tree.layers.get(id) : undefined;
  const block = layer?.item;
  const zone = area !== "page" ? config[area] : undefined;
  const visible = landingRegions[config.variant];
  const slide = (id && slides[id]) || 0;
  const field = selection.field ?? 0;

  function update(next: Draft) {
    if (practice) setPractice(next);
    else setBook(prev => ({ ...prev, pages: prev.pages.map(p => p.id === next.id ? next : p) }));
  }
  function commit(now: Frame, key = "") {
    if (now === draft.now) return;
    const stamp = Date.now();
    const merge = key && last.current.key === key && (key.startsWith("drag/") || stamp - last.current.stamp < 800);
    const past = merge ? last.current.past : [...draft.past.slice(-47), draft.now];
    last.current = { key, stamp, past };
    update({ ...draft, now, past, future: [] });
  }
  function undo(redo = false) {
    const from = redo ? draft.future : draft.past;
    const now = from.at(-1);
    if (!now) return;
    last.current.key = "";
    update({ ...draft, now,
      past: redo ? [...draft.past, draft.now] : draft.past.slice(0, -1),
      future: redo ? draft.future.slice(0, -1) : [...draft.future, draft.now],
    });
  }
  function choose(next: Selection) {
    if (area === next.area && id === next.id && field === (next.field ?? 0)) return;
    last.current.key = "";
    update({ ...draft, now: { config, selection: next } });
  }
  function layout(variant: LayoutVariant) {
    if (config.variant !== variant)
      commit({ config: { ...config, variant }, selection: { area: variant === "stack" ? "page" : "sider" } });
  }
  function patchPage(patch: Partial<typeof config>, key = "") {
    commit({ config: { ...config, ...patch }, selection }, key);
  }
  function patchZone(patch: Partial<LandingZone>, key = "") {
    const target = tree.zones.get(id ?? area);
    if (!target || target.hidden || target.locked) return;
    commit({ config: changeZone(config, target, z => ({ ...z, ...patch })), selection }, key);
  }
  function patchItem(patch: Partial<LandingBlock>, key = "", nextField = field) {
    if (!layer || layer.locked || layer.hidden) return;
    commit({ config: patchLayer(config, layer, patch), selection: { area, id, field: nextField } }, key);
  }
  function editText(target: Selection, value: string, group = false) {
    const entry = target.id && tree.layers.get(target.id);
    if (!entry || entry.locked || entry.hidden) return;
    const n = target.field ?? 0;
    const item = entry.item;
    if (item.texts[n] === value) return;
    const texts = item.texts.toSpliced(n, 1, value);
    commit({ selection: target, config: patchLayer(config, entry, { texts }) }, group ? item.id + "-text-" + n : "");
  }
  function place(source: Source, to?: string, at?: number) {
    const destination = to ?? (block?.container ? block.id : layer?.parent.key ?? (area === "page" ? "content" : area));
    const target = tree.zones.get(destination);
    if (!target || !tree.accepts(source, target)) {
      void notice.info("请选择可编辑的区域或容器");
      return;
    }
    commit(insert(draft.now, tree, source, target, at ?? target.zone.items.length, draft.type));
  }
  function remove() {
    if (!layer || layer.locked || layer.hidden) return;
    if ([...landingBlocks([layer.item])].some(b => config.layers?.[b.id]?.locked)) {
      void notice.info("请先解锁容器里的组件");
      return;
    }
    commit(removeLayer(config, layer));
    if (!practice) void notice.success("已删除组件，可撤销");
  }
  function duplicate() {
    if (!layer || layer.locked || layer.hidden) return;
    commit(duplicateLayer(config, layer));
  }
  function toggleLayer(itemId: string, key: keyof LayerState) {
    const target = tree.layers.get(itemId);
    if (!target) return;
    const next = toggleState(config, target, key);
    if (next !== config) commit({ config: next, selection: { area: target.parent.area, id: itemId } });
  }
  function switchPage(current: string) {
    last.current.key = "";
    lastPage.current.set(draft.type, draft.id);
    setBook(prev => ({ ...prev, current }));
  }
  function switchType(type: Draft["type"]) {
    const previous = lastPage.current.get(type);
    const pages = book.pages.filter(p => p.type === type);
    switchPage(pages.find(p => p.id === previous)?.id ?? pages[0].id);
  }
  function addPage(page: Draft) {
    last.current.key = "";
    lastPage.current.set(draft.type, draft.id);
    setBook(prev => ({ ...prev, current: page.id, pages: [...prev.pages, page] }));
  }
  function create(name: string, blank: boolean) {
    addPage(makeDraft(name, undefined, draft.type, blank));
  }
  function deletePage() {
    if (protectedPages.has(draft.id) || practice) return;
    last.current.key = "";
    setBook(prev => ({ current: draft.type === "landing" ? "travel" : draft.type, removed: draft, pages: prev.pages.filter(p => p.id !== draft.id) }));
  }
  function recover() {
    const removed = book.removed;
    if (!removed) return;
    let name = removed.name;
    while (book.pages.some(p => p.name === name)) name += " · 恢复";
    last.current.key = "";
    setBook({ current: removed.id, pages: [...book.pages, { ...removed, name }] });
  }
  function lesson(start: boolean) {
    last.current.key = "";
    setPractice(start ? makeDraft("练习", "practice") : undefined);
    setHelp(start);
  }
  function changeSlide(itemId: string, index: number) {
    setSlides(prev => ({ ...prev, [itemId]: index }));
    if (id === itemId && !preview) choose({ area, id, field: index * 4 });
  }
  return {
    book, draft, originalPreset, config, area, id, block, zone, visible, field, slide, slides, changeSlide,
    layer, tree, published, toggleLayer, snap, setSnap,
    choose, layout, patchPage, patchZone, patchItem, editText, place, remove, duplicate, undo,
    switchPage, switchType, create, addPage, deletePage, recover, lesson, practice, preview, setPreview,
    help, setHelp, device, setDevice, saved, context, notice,
  };
}
export type Studio = ReturnType<typeof useStudio>;
