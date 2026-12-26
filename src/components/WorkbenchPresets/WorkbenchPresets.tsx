import { useWorkbenchText } from "../WorkbenchLanguage/text";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Alert, Button, Drawer, Grid, Input, Modal, Segmented, Select, message } from "antd";
import { CloseOutlined, PlusOutlined, StarFilled } from "@ant-design/icons";
import { useNavigate } from "react-router";
import { showcaseCatalog } from "../../routes/showcaseCatalog";
import { useThemeStore } from "../../store/themeStore";
import { normalizeThemeSettings } from "../../uiComponents/Theme/themeSettings";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { PresetLibrary } from "../../shared/presets/PresetLibrary";
import { defaultFolder, duplicateName, matchingPreset, presetVersion, type Preset, type Snapshot } from "../../shared/presets/model";
import { copyText } from "../../utils/copyText/copyText";
import { beforeRestore, drafts, loadPresets, newPreset, restorePreset, usePresets, writePreset } from "./store";
import s from "./presets.module.css";

export function PresetsTrigger({ onOpen }: { onOpen: () => void }) {
  const t = useWorkbenchText();
  const count = usePresets(state => state.items.length);
  const open = usePresets(state => state.drawer);
  return <button type="button" aria-label={t("我的收藏") + " · " + count} aria-expanded={open}
    className={s.trigger} onClick={() => {
      if (!open) onOpen();
      usePresets.setState({ drawer: !open, related: undefined });
    }}>
    <StarFilled className={s.gold} /><span>{t("我的收藏")}</span>{count > 0 && <small>{count}</small>}
  </button>;
}

const closeEditor = () => usePresets.setState({ editor: undefined });
const closeDrawer = () => usePresets.setState({ drawer: false, related: undefined });
const reason = (e: unknown) => e instanceof Error ? e.message : "操作失败，请稍后重试。";
const route = (path: string) => showcaseCatalog.find(entry => entry.path === path);
const PresetIcon = lazy(() => import("./PresetIcon"));

function preview(item: Snapshot) {
  const fallback = <CommonIcon name={route(item.path)?.icon ?? "star"} size={28} />;
  if (item.path !== "/icons") return fallback;
  return <Suspense fallback={fallback}><PresetIcon item={item} /></Suspense>;
}

function difference(left: Preset, right: Preset) {
  const keys = [...new Set([...Object.keys(left.params), ...Object.keys(right.params)])];
  const changed = keys.filter(k => JSON.stringify(left.params[k]) !== JSON.stringify(right.params[k]));
  const format = (value: unknown) => value === undefined ? "默认" : JSON.stringify(value, null, 2);
  return <div className={s.diff}>{changed.map(k => <details key={k}>
    <summary>{k}</summary>
    <div><pre>{format(left.params[k])}</pre><pre>{format(right.params[k])}</pre></div>
  </details>)}</div>;
}

type Editor = NonNullable<ReturnType<typeof usePresets.getState>["editor"]>;
type Persist = (old: Preset | undefined, next: Preset | undefined) => Promise<void>;

function suggestName(shot: Snapshot, items: Preset[], folder: string) {
  const base = (shot.label + (shot.summary ? " · " + shot.summary : "")).slice(0, 48).trim();
  let name = base;
  for (let i = 2; duplicateName(items, folder, name); i++) {
    const suffix = " (" + i + ")";
    name = base.slice(0, 48 - suffix.length) + suffix;
  }
  return name;
}

function EditorDialog({ editor, persist }: { editor: Editor; persist: Persist }) {
  const t = useWorkbenchText();
  const { shot, original, editOnly } = editor;
  const { busy, items, ready, problem } = usePresets();
  const folders = [...new Set([defaultFolder, ...items.map(p => p.folder)])];
  const [update, setUpdate] = useState(editOnly);
  const [suggested] = useState(() => suggestName(shot, items, original?.folder ?? defaultFolder));
  const [name, setName] = useState(editOnly && original ? original.name : suggested);
  const [folder, setFolder] = useState(original?.folder ?? defaultFolder);
  const [creating, create] = useState(false);
  const [added, setAdded] = useState("");
  const [error, setError] = useState("");
  const target = (creating ? added : folder).trim();
  const old = update ? original : undefined;
  const duplicate = duplicateName(items, target, name, old?.id);
  const invalid = creating && folders.some(f => f.toLowerCase() === target.toLowerCase());
  const existing = matchingPreset(items, shot);

  async function save() {
    if (!ready || busy || !target || !name.trim() || invalid || duplicate) return;
    if (existing && existing.id !== old?.id) {
      setError("这组参数已收藏为「" + existing.name + "」，请在我的收藏中管理。");
      return;
    }
    try {
      const next = editOnly && old ? { ...old, name: name.trim(), folder: target }
        : newPreset(shot, name.trim(), target, old);
      await persist(old, next);
      closeEditor();
      if (!editOnly) usePresets.setState(state => ({ sources: { ...state.sources, [shot.group]: next.id } }));
    } catch (e) { setError(reason(e)); }
  }

  return <Modal open title={t(editOnly ? "管理收藏方案" : "收藏方案")} onCancel={closeEditor}
    closable={!busy} mask={{ closable: false }} keyboard={!busy} width={448}
    okText={t(editOnly ? "保存修改" : update ? "确认更新" : "确认收藏")} cancelText={t("取消")}
    okButtonProps={{ disabled: !ready || !target || !name.trim() || duplicate || invalid }}
    cancelButtonProps={{ disabled: busy }} confirmLoading={busy} onOk={save}>
    <div className={s.form}>
      <div className={s.overview}>{preview(shot)}<div><strong>{shot.label}</strong><div>{shot.summary}</div></div></div>
      {!editOnly && original && <Segmented block value={update ? "update" : "new"}
        options={[{ label: t("另存为新方案"), value: "new" }, { label: t("更新原方案"), value: "update" }]}
        onChange={value => {
          setUpdate(value === "update");
          setName(value === "update" ? original.name : suggested);
          setError("");
        }} />}
      <label>{t("方案名称")}<Input maxLength={48} showCount value={name}
        onChange={e => { setName(e.target.value); setError(""); }} /></label>
      <div>
        <div className={s.between}>{t("收藏夹")}<Button type="link" size="small" onClick={() => create(!creating)}>
          {creating ? t("选择已有收藏夹") : <><PlusOutlined />{t("新建收藏夹")}</>}
        </Button></div>
        {creating ? <Input aria-label="新收藏夹名称" maxLength={24} value={added} onChange={e => setAdded(e.target.value)} />
          : <Select aria-label="收藏夹" value={folder} options={folders.map(value => ({ value, label: value }))}
              style={{ width: "100%" }} onChange={setFolder} />}
      </div>
      {original && !editOnly && <Alert type={update ? "warning" : "info"} showIcon
        title={update ? "将替换「" + original.name + "」的参数" : "保留原方案「" + original.name + "」"} />}
      <small>{t("参数和复制代码保存在本机浏览器。请勿保存密钥、私密链接或真实个人信息。")}</small>
      {!ready && !busy && <Button onClick={loadPresets}>重新读取收藏</Button>}
      {(invalid || duplicate || error || problem) && <Alert type="error" title={invalid ? "该收藏夹已存在" :
        duplicate ? "该收藏夹已有同名方案" : error || problem} />}
    </div>
  </Modal>;
}

export function WorkbenchPresets({ path }: { path: string }) {
  const t = useWorkbenchText();
  const { items, ready, busy, drawer, editor, problem, related } = usePresets();
  const [api, messages] = message.useMessage();
  const [modal, confirmations] = Modal.useModal();
  const [manual, setManual] = useState("");
  const navigate = useNavigate();
  const wide = Grid.useBreakpoint().xl;
  useEffect(() => {
    void loadPresets();
    const refresh = () => { if (document.visibilityState === "visible") void loadPresets(); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);
  const sorted = useMemo(() => related ? items.filter(item => item.group === related)
    : [...items].sort((a,b) => Number(b.path === path) - Number(a.path === path)), [items, path, related]);
  const title = t(related ? "本组件收藏" : "我的收藏") + " · " + sorted.length;

  function notify(text: string, undo: () => void | Promise<void>) {
    const key = "preset-action";
    void api.success({ key, duration: 6, content: <>{text} <Button type="link" size="small" onClick={async () => {
      api.destroy(key);
      try { await undo(); } catch (e) { void api.error(reason(e)); }
    }}>{t("撤销")}</Button></> });
  }
  const persist: Persist = async (old, next) => {
    const value = await writePreset(old, next);
    notify(value ? (old ? "已更新" : "已收藏") + "「" + value.name + "」" : "已取消收藏", async () => {
      await writePreset(value, old);
    });
  };
  function apply(item: Preset) {
    function run() {
      const previous = drafts.get(item.path);
      const last = previous && !previous.disabled ? previous.snapshot() : undefined;
      const theme = useThemeStore.getState();
      const restore = (snapshot: Snapshot, id?: string) => {
        if (drafts.get(snapshot.path)?.disabled) {
          void api.warning("请先保存或放弃工作表草稿，再切换方案。");
          return false;
        }
        try { beforeRestore.get(snapshot.path)?.(); }
        catch {
          void api.error("当前页面的修改未能写入本机，已保留编辑内容并停止切换。");
          return false;
        }
        if (snapshot.path === "/theme") theme.setSettings(normalizeThemeSettings(snapshot.params.settings));
        restorePreset(snapshot, id);
        return true;
      };
      if (!restore(item, item.id)) return;
      if (path !== item.path) void navigate(item.path);
      if (item.path === "/theme") notify("已应用「" + item.name + "」", () => {
        restore({ ...item, params: { settings: theme.draft } }, previous?.sourceId);
      });
      else if (last && last.group !== "/layout:landing") notify("已应用「" + item.name + "」", () => {
        restore(last, previous?.sourceId);
      });
      else void api.success("已应用「" + item.name + "」");
      window.scrollTo({ top: 0 });
    }
    if (item.group === "/layout:landing") modal.confirm({ title: "新建一份页面副本？",
      content: "应用后会在页面搭建器中创建独立副本，原页面继续保留。", onOk: run });
    else if (item.path === "/theme") modal.confirm({ title: "替换工作台主题设置？",
      content: "该方案会应用并保存到当前工作台，包括主题切换和校时设置。", onOk: run });
    else run();
  }
  const list = drawer && <>
    {related && <Button type="link" onClick={() => usePresets.setState({ related: undefined })}>{t("查看全部收藏")}</Button>}
    {problem && <Alert type="warning" title={problem} action={<Button size="small" onClick={loadPresets}>{t("重试")}</Button>} />}
    {!ready && busy && <p role="status">正在读取收藏…</p>}
    {ready && <PresetLibrary<Preset> translate={t} key={related ?? "all"} items={sorted} preview={preview} compare={difference}
      canApply={item => !!route(item.path) && item.version === presetVersion}
      onApply={apply} onCopy={async item => {
        if (await copyText(item.code)) void api.success("已复制「" + item.name + "」");
        else setManual(item.code);
      }}
      onEdit={item => usePresets.setState({ editor: { shot: item, original: item, editOnly: true } })}
      onRemove={item => modal.confirm({ title: "取消收藏「" + item.name + "」？", content: "同一组件的其他方案会保留。",
        okText: "取消收藏", cancelText: "返回", okButtonProps: { danger: true },
        onOk: async () => { try { await persist(item, undefined); } catch (e) { void api.error(reason(e)); } } })}
      emptyAction={<Button onClick={() => {
        const current = drafts.get(path);
        if (current?.disabled) void api.warning("请先保存或放弃工作表草稿。");
        else if (current?.visible) usePresets.setState({ editor: { shot: current.snapshot(), editOnly: false } });
        else void api.info("请先选择一个可复制的组件示例。");
      }}>{t("收藏当前参数")}</Button>} />}
  </>;
  return <>
    {messages}{confirmations}
    {drawer && wide && <aside className={s.shelf} aria-label={t("我的收藏")}>
      <div className={s.between}><strong>{title}</strong>
        <Button type="text" aria-label={t("关闭收藏")} icon={<CloseOutlined />} onClick={closeDrawer} />
      </div>{list}
    </aside>}
    <Drawer title={title} open={drawer && !wide} onClose={closeDrawer}
      size="min(410px, 100vw)" destroyOnHidden>{!wide && list}</Drawer>
    {editor && <EditorDialog editor={editor} persist={persist} />}
    <Modal open={!!manual} title="请手动复制代码" footer={null} onCancel={() => setManual("")}>
      <Input.TextArea readOnly rows={12} value={manual} onFocus={e => e.target.select()} />
    </Modal>
  </>;
}
