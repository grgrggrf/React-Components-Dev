import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Checkbox, message, Spin } from "antd";
import { BusinessTable } from "../../uiComponents/BusinessTable";
import type { TableAuditEntry, TableColumnLayout, TableQuery, TableRecord, TableWorkflow } from "../../uiComponents/BusinessTable/types";
import { WorkflowSettings } from "./WorkflowSettings";
import { ExcelSettings, type TransferSettings } from "./ExcelSettings";
import { SheetSettings } from "./SheetSettings";
import type { WorksheetEditing } from "../../uiComponents/WorksheetTable";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { DropdownSelect, type DropdownOption } from "../../uiComponents/DropdownSelect";
import { normalizeTableQuery } from "../../shared/businessTable/model";
import { preferenceStorageKey, readPreferences } from "../../shared/businessTable/preferences";
import { copyText } from "../../utils/copyText/copyText";
import { sceneKeys, scenes, type SceneKey } from "./scenes";
import { buildSnippet, tablePresetData, type TableEngine } from "./snippet";
import { TableSettings } from "./TableSettings";
import { tableAccess } from "../../shared/businessTable/access";
import { defaults, type StudioSettings } from "./studioDefaults";
import { AnalysisSettings } from "./AnalysisSettings";
import { analysisPresets } from "./analysisPresets";
import { AccessSettings } from "./AccessSettings";
import { initialAccess, presetPermissions, type AccessOptions } from "./accessPresets";
import { GovernanceSettings } from "./GovernanceSettings";
import { identities, governanceDefaults, type GovernanceOptions } from "./governancePresets";
import type { GovernanceState, TableField } from "../../uiComponents/BusinessTable/types";

const WorksheetTable = lazy(() => import("../../uiComponents/WorksheetTable").then(module => ({ default: module.WorksheetTable })));
const engines = [
  { key: "BusinessTable", title: "A · 管理表格", library: "Ant Design", hint: "按记录查看详情、编辑和批量处理", icon: "table" },
  { key: "WorksheetTable", title: "C · 可编辑工作表", library: "AG Grid Community", hint: "双击单元格编辑，使用键盘在网格内移动", icon: "worksheet" },
] as const;
const sceneOptions: DropdownOption<SceneKey>[] = sceneKeys.map(value => {
  const scene = scenes[value];
  return {
    value, label: scene.label, icon: <CommonIcon name={scene.icon} size={16} color="currentColor" />,
    aliases: [scene.title, scene.area, scene.noun, scene.description,
      ...scene.fields.flatMap(field => [field.label, ...(field.options ?? [])])],
  };
});
const panelClass = "min-w-0 rounded-xl border border-app-border bg-app-surface";
const workflowDefaults: TableWorkflow = { audit: true, softDelete: true, batchResults: true, versionCheck: true, logLimit: 200 };
const initialQuery: TableQuery = {
  keyword: "", status: "", scope: "", filters: {}, sort: { key: "time", direction: "desc" }, page: 1, pageSize: 5,
};

interface StudioView {
  layout: TableColumnLayout;
  rememberLayout: boolean;
  rememberFilters: boolean;
  savedQuery?: TableQuery;
}

function studioKey(engine: TableEngine, scene: SceneKey) {
  return preferenceStorageKey(engine === "WorksheetTable", "workbench:" + scene);
}

function initialViews() {
  const views: Record<string, StudioView> = {};
  for (const { key: engine } of engines) {
    for (const scene of sceneKeys) {
      const key = studioKey(engine, scene);
      const saved = readPreferences(key, scenes[scene].fields, true);
      views[key] = { layout: saved.layout ?? {}, rememberLayout: !!saved.layout,
        rememberFilters: !!saved.query, savedQuery: saved.query };
    }
  }
  return views;
}

export default function BusinessTableShowcase() {
  const [engine, setEngine] = usePresetState<TableEngine>("engine", "BusinessTable");
  const [sheetEditing, setSheetEditing] = usePresetState<WorksheetEditing | undefined>("sheetEditing", { saveMode: "manual", selectionSum: false });
  const [sheetPending, setSheetPending] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [sceneKey, setSceneKey] = usePresetState<SceneKey>("sceneKey", "shop");
  const [options, setSettings] = usePresetState("options", defaults);
  const [analysisByScene, setAnalysis] = usePresetState("analysisByScene", analysisPresets);
  const analysis = analysisByScene[sceneKey];
  const [accessByScene, setAccess] = usePresetState<Partial<Record<SceneKey, AccessOptions>>>("accessByScene", {});
  const access = useMemo(() => accessByScene[sceneKey] ?? initialAccess(sceneKey), [accessByScene, sceneKey]);
  const [savedViews] = usePresetState<Record<string, StudioView>>("views", {});
  const [views, setViews] = useState(() => ({ ...initialViews(), ...savedViews }));
  const viewKey = studioKey(engine, sceneKey);
  const view = views[viewKey];
  const layout = view.layout;
  const settings = useMemo(() => ({
    ...options, rememberLayout: view.rememberLayout, rememberFilters: view.rememberFilters,
    showName: !layout.hidden?.includes("field:name"), showTime: !layout.hidden?.includes("field:time"),
    showAttachmentColumn: !layout.hidden?.includes("__attachments"),
  }), [options, view, layout]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [allRows, setAllRows] = usePresetState<Record<string, TableRecord[]>>("allRows", {});
  const [logs, setLogs] = useState<Record<string, TableAuditEntry[]>>({});
  const [transfers, setTransfers] = usePresetState<Partial<Record<SceneKey, TransferSettings>>>("transfers", {});
  const transfer = useMemo<TransferSettings>(() => transfers[sceneKey] ?? { excel: {} }, [transfers, sceneKey]);
  const empty = !!transfer.empty;
  const dataKey = empty ? sceneKey + "-empty" : transfer.sample ? sceneKey + "-sample" : sceneKey;
  const [savedSchemas] = usePresetState<Record<string, TableField[]>>("schemas", {});
  const [schemas, setSchemas] = useState<Record<string, TableField[]>>(() => {
    const saved = savedSchemas[dataKey];
    if (!saved) return {};
    return { [dataKey]: saved.map(field => ({
      ...field, derive: scenes[sceneKey].fields.find(item => item.key === field.key)?.derive,
    })) };
  });
  const [states, setStates] = useState<Record<string, GovernanceState>>({});
  const [governanceOptions, setGovernanceOptions] = usePresetState<Record<string, GovernanceOptions>>("governanceOptions", {});
  const controls = governanceOptions[dataKey] ?? governanceDefaults;
  const user = identities.find(u => u.id === controls.userId && u.role === access.role)
    ?? identities.find(u => u.role === access.role)!;
  const updateControls = (next: GovernanceOptions) => setGovernanceOptions(prev => ({ ...prev, [dataKey]: next }));
  const governance = useMemo(() => controls.enabled ? {
    tableId: dataKey, user, users: identities, features: controls.features,
    reminderSeconds: controls.reminderSeconds, syncSeconds: controls.syncSeconds,
  } : undefined, [controls, dataKey, user]);
  const [workflows, setWorkflows] = usePresetState<Partial<Record<SceneKey, TableWorkflow>>>("workflows", {});
  const workflow = workflows[sceneKey] ?? workflowDefaults;
  const [simulation, setSimulation] = useState<"conflict" | "partial">();
  function simulate(mode?: "conflict" | "partial") {
    setSimulation(mode);
  }
  const [queries, setQueries] = usePresetState<Record<string, TableQuery>>("queries", () => {
    const initial: Record<string, TableQuery> = {};
    for (const key of sceneKeys) initial[key] = initialQuery;
    for (const [key, saved] of Object.entries(views)) if (saved.savedQuery) initial[key] = saved.savedQuery;
    return initial;
  });
  const [messageApi, context] = message.useMessage();
  const scene = scenes[sceneKey];
  const rows = useMemo(() => allRows[dataKey] ?? (empty ? [] : transfer.sample ? Array.from({ length: 1000 }, (_, i) => ({
    id: "DEMO-" + String(i + 1).padStart(4, "0"),
    values: { ...scene.rows[i % scene.rows.length].values },
  })) : scene.rows), [allRows, dataKey, empty, transfer.sample, scene]);
  const queryKey = empty ? dataKey : view.rememberFilters ? viewKey : sceneKey;
  const fields = schemas[dataKey] ?? scene.fields;
  const query = normalizeTableQuery(queries[queryKey] ?? initialQuery, settings.allowAttachments, fields, analysis.allowMultiSort);
  const changeQuery = useCallback((next: TableQuery) => {
    setQueries(previous => ({ ...previous, [queryKey]: next }));
  }, [queryKey]);
  function blockDraftReset() {
    if (!sheetPending) return false;
    messageApi.warning({ key: "worksheet-drafts", content: "此操作会重置工作表，请先保存或放弃修改。" });
    return true;
  }
  function changeAccess(next: AccessOptions) {
    if (blockDraftReset()) return;
    simulate();
    // 演示切换身份时，不把上一角色输入的原文、查询条件带到另一张表和复制代码。
    if (access.role !== next.role || access.permissions.fields !== next.permissions.fields) {
      setQueries(previous => {
        const updated = { ...previous };
        for (const key of [sceneKey, sceneKey + "-empty", ...engines.map(engine => studioKey(engine.key, sceneKey))]) {
          const current = updated[key];
          if (current) updated[key] = { ...current, page: 1, keyword: "", scope: "", status: "", filters: {} };
        }
        return updated;
      });
    }
    setAccess(prev => ({ ...prev, [sceneKey]: next }));
  }
  const worksheet = engine === "WorksheetTable";
  const currentOrder = layout.order;
  const changeLayout = useCallback((next: TableColumnLayout) => {
    setViews(previous => ({ ...previous, [viewKey]: { ...previous[viewKey], layout: next } }));
  }, [viewKey]);
  function setOrder(order: string[]) {
    changeLayout({ ...layout, order });
  }
  const clearKey = useRef("");
  useEffect(() => {
    if (!clearKey.current) return;
    try { localStorage.removeItem(clearKey.current); } catch { messageApi.warning("无法清除此设备上的表格偏好"); }
    clearKey.current = "";
  }, [view.rememberLayout, messageApi]);

  function changeSettings(patch: Partial<StudioSettings>) {
    // 滑块更新可能与另一个控件的操作交错，只合并本次实际变更的字段。
    setSettings(current => ({
      ...current, ...patch,
      appearance: patch.appearance ? { ...current.appearance, ...patch.appearance } : current.appearance,
    }));
    const next = { ...settings, ...patch };
    if (view.rememberLayout && !next.rememberLayout) clearKey.current = viewKey;
    if (settings.allowAttachments && !next.allowAttachments) {
      setQueries(previous => {
        const updated = { ...previous };
        for (const key of Object.keys(previous)) updated[key] = normalizeTableQuery(previous[key], false);
        return updated;
      });
    }
    if (!empty && next.rememberFilters !== view.rememberFilters) {
      const target = next.rememberFilters ? viewKey : sceneKey;
      setQueries(prev => ({ ...prev, [target]: query }));
    }
    // 外观变化不重建列布局，也不触发列偏好写入。
    if (next.rememberFilters === view.rememberFilters && next.rememberLayout === view.rememberLayout
      && next.showName === settings.showName && next.showTime === settings.showTime
      && next.showAttachmentColumn === settings.showAttachmentColumn) return;
    const hidden = new Set(layout.hidden);
    function show(id: string, visible: boolean) {
      if (visible) hidden.delete(id); else hidden.add(id);
    }
    show("field:name", next.showName);
    show("field:time", next.showTime);
    show("__attachments", next.showAttachmentColumn);
    setViews(previous => ({ ...previous, [viewKey]: {
      layout: { ...layout, hidden: [...hidden] },
      rememberLayout: next.rememberLayout, rememberFilters: next.rememberFilters,
    } }));
  }

  const availableFields = useMemo(() => tableAccess(fields, access.permissions).fields, [fields, access.permissions]);
  const props = useMemo(() => ({
    fields, rows, title: scene.title, noun: scene.noun, statusKey: "state", scopeKey: scene.scopeKey,
    governance, governanceState: states[dataKey],
    onGovernanceChange: (next: GovernanceState) => setStates(prev => ({ ...prev, [dataKey]: next })),
    onFieldsChange: (next: TableField[]) => {
      setSchemas(prev => ({ ...prev, [dataKey]: next }));
      changeQuery({ ...initialQuery, pageSize: query.pageSize });
    },
    permissions: access.permissions, rowActions: access.actions.filter(a => a.label.trim()),
    workflow: { ...workflow, operator: workflow.operator?.trim() || (governance ? user.name : access.role) },
    auditEntries: logs[dataKey] ?? [], virtualScroll: transfer.scroll,
    // 隐藏页面合计时也保留导出的分组依据，避免把不同币种加在一起。
    excelOptions: { ...transfer.excel, totalFields: transfer.excel.totalFields ?? analysis.summary.fields,
      totalGroupBy: analysis.summary.groupBy,
      onInlinePreviewChange: (open: boolean) => setTransfers(prev => {
        const current = prev[sceneKey] ?? { excel: {} };
        return { ...prev, [sceneKey]: { ...current, excel: { ...current.excel, defaultInlinePreview: open } } };
      }) },
    onAuditChange: (entries: TableAuditEntry[]) => setLogs(previous => ({ ...previous, [dataKey]: entries })),
    validateBatchRow: (_row: TableRecord, _type: "update" | "delete", index: number) => {
      if (simulation !== "partial" || index !== 0) return;
      setSimulation(undefined);
      return "模拟服务繁忙，本条未提交，请重试";
    },
    query, onQueryChange: changeQuery,
    rowExpansion: analysis.expand ? analysis.expansionMode : undefined,
    summary: analysis.showSummary ? analysis.summary : undefined,
    onSummaryEnabledChange: (enabled: boolean) => setAnalysis(prev => ({
      ...prev, [sceneKey]: { ...prev[sceneKey], summary: { ...prev[sceneKey].summary, defaultEnabled: enabled } },
    })),
    formatRules: analysis.highlight ? analysis.rules.filter(rule => String(rule.value).trim()) : undefined,
    allowMultiSort: analysis.allowMultiSort,
    pageSize: query.pageSize, batchAction: scene.batchAction, validate: scene.validate,
    appearance: { accentColor: scene.accent, ...settings.appearance },
    allowAttachments: settings.allowAttachments, allowExcel: settings.allowExcel,
    allowColumnPinning: settings.allowColumnPinning, allowColumnResize: settings.allowColumnResize,
    allowColumnVisibility: settings.allowColumnVisibility, columnLayout: layout, onColumnLayoutChange: changeLayout,
    preferenceKey: !empty && settings.rememberLayout ? "workbench:" + sceneKey : undefined, rememberFilters: settings.rememberFilters,
    maxAttachmentSizeMB: settings.maxAttachmentSizeMB,
    ...(worksheet && {
      sheetEditing: sheetEditing && { ...sheetEditing, sumGroupBy: analysis.summary.groupBy },
      onSelectionSumChange: (selectionSum: boolean) => setSheetEditing(prev => prev && { ...prev, selectionSum }),
      onSheetPendingChange: setSheetPending,
      allowColumnMove: settings.allowColumnMove, animateColumnMove: settings.animateColumnMove,
      columnMoveDuration: settings.columnMoveDuration }),
    onRowsChange: (next: TableRecord[]) => {
      if (worksheet && failNext && sheetPending) {
        setFailNext(false);
        throw new Error("模拟网络中断，草稿已保留，请重试保存");
      }
      if (simulation === "conflict" && rows.length === next.length) {
        const index = next.findIndex((row, i) => row !== rows[i] && !row.deletedAt && !rows[i].deletedAt);
        if (index >= 0) {
          const current = rows[index];
          const other = { ...current, version: Number(current.version ?? 0) + 1,
            values: { ...current.values, title: current.values.title + "（已复核）" } };
          setAllRows(previous => ({ ...previous, [dataKey]: rows.map(row => row === current ? other : row) }));
          setSimulation(undefined);
          if (workflow.audit) {
            const entry = { id: current.id, action: "编辑", operator: "同事 · 模拟", at: new Date().toISOString(),
              changes: [{ field: "title", before: current.values.title, after: other.values.title }] };
            setLogs(previous => ({ ...previous, [dataKey]: [entry, ...(previous[dataKey] ?? [])].slice(0, workflow.logLimit) }));
          }
          throw Object.assign(new Error("记录版本已变化，请重新加载"), { status: 409 });
        }
      }
      setAllRows(previous => ({ ...previous, [dataKey]: next }));
    },
  }), [fields, rows, scene, sceneKey, settings, analysis, access, query, changeQuery, worksheet, layout, changeLayout, logs, workflow, simulation, dataKey, transfer,
    sheetEditing, failNext, sheetPending, governance, states, user, empty]);
  function demoMove() {
    const order = currentOrder?.length ? [...currentOrder] : [...fields.filter(f => f.key !== "id").map(f => "field:" + f.key), "__attachments"];
    const visible = new Set(fields.filter(f => !f.hidden).map(f => "field:" + f.key));
    if (settings.allowAttachments && settings.showAttachmentColumn) visible.add("__attachments");
    for (const id of layout.hidden ?? []) visible.delete(id);
    if (settings.allowColumnPinning) for (const id of Object.keys(layout.pinned ?? {})) visible.delete(id);
    const displayed = order.filter(key => visible.has(key));
    if (displayed.length < 2) {
      messageApi.info("请保留至少两列未固定的可见业务列，再演示换位");
      return;
    }
    const from = Math.max(0, displayed.indexOf("field:state"));
    const moving = displayed[from];
    displayed.splice(from, 1);
    displayed.splice(from === 0 ? Math.min(2, displayed.length) : 0, 0, moving);
    let index = 0;
    setOrder(order.map(key => visible.has(key) ? displayed[index++] : key));
  }
  function showEmpty() {
    let missingId = "未匹配编号";
    while (rows.some(row => row.id.includes(missingId))) missingId += "0";
    changeQuery({ ...initialQuery, pageSize: query.pageSize, filters: { id: { text: missingId } } });
  }
  const snippet = useMemo(() => codeOpen ? buildSnippet(engine, props) : "", [codeOpen, engine, props]);
  function presetData() {
    const projected = tablePresetData(props);
    return {
      engine, sheetEditing, sceneKey, options, analysisByScene: { ...analysisPresets, [sceneKey]: analysis },
      accessByScene: { [sceneKey]: access }, views: { [viewKey]: { ...view, savedQuery: undefined } },
      allRows: allRows[dataKey] ? { [dataKey]: projected.rows } : {},
      transfers: { [sceneKey]: transfer }, schemas: schemas[dataKey] ? { [dataKey]: projected.fields } : {},
      governanceOptions: { [dataKey]: controls }, workflows: { [sceneKey]: workflow },
      queries: { [queryKey]: projected.query },
    };
  }
  async function copy() {
    if (await copyText(snippet || buildSnippet(engine, props))) {
      messageApi.success("已复制当前表格配置和数据");
    } else {
      setCodeOpen(true);
      messageApi.info("请在下方选中并复制代码");
    }
  }
  return <main className="mx-auto grid w-full min-w-0 max-w-[1500px] gap-4 px-1 py-2 text-app-text sm:gap-5 sm:px-3 lg:px-5">
    {context}
    <header className="grid gap-3"><h1 className="m-0 text-2xl font-semibold text-app-heading"><WorkbenchText>业务表格</WorkbenchText></h1>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="表格类型">
        {engines.map(item => <button type="button" key={item.key} aria-pressed={engine === item.key}
          className={`flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-app-primary ${engine === item.key ? "border-app-primary bg-app-selected" : "border-app-border bg-app-surface hover:bg-app-elevated"}`}
          onClick={() => {
            if (engine === item.key || blockDraftReset()) return;
            setFailNext(false); setEngine(item.key);
          }}>
          <CommonIcon name={item.icon} size={24} color="currentColor" />
          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-2"><strong className="font-semibold text-app-heading">{item.title}</strong>
              <span className="text-xs text-app-secondary">{item.library}</span></span>
            <span className="mt-1 block text-sm text-app-secondary">{item.hint}</span>
          </span>
        </button>)}
      </div>
    </header>
    <section className={panelClass + " p-3 sm:p-4"} aria-label="业务场景与表格设置">
      <div className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[auto_minmax(0,16rem)_1fr_auto] sm:gap-3">
        <label htmlFor="business-table-scene" className="text-sm font-semibold text-app-secondary">项目分类</label>
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <DropdownSelect<SceneKey> id="business-table-scene" appearance="theme" searchable animation="none"
            options={sceneOptions} value={sceneKey} emptyText="没有匹配的项目分类"
            onChange={value => { if (value && value !== sceneKey && !blockDraftReset()) { simulate(); setFailNext(false); setSceneKey(value); } }} />
        </div>
        <span className="col-span-2 text-xs text-app-secondary sm:col-span-1">共 {sceneKeys.length} 类 · 可搜索名称、简称或字段</span>
        <Button className="col-start-2 row-start-1 sm:col-start-4" aria-expanded={settingsOpen} aria-controls="business-table-settings" icon={<CommonIcon name="settings" size={16} />}
          onClick={() => setSettingsOpen(!settingsOpen)}>表格设置</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Checkbox checked={empty} onChange={e => {
          if (blockDraftReset()) return;
          const checked = e.target.checked;
          simulate();
          setFailNext(false);
          setTransfers(prev => ({ ...prev, [sceneKey]: { ...transfer, sample: false, empty: checked } }));
        }}>模拟空表</Checkbox>
        {empty && <small className="text-app-secondary">从空表开始，可新增或导入记录。数据与原表分开保存。</small>}
      </div>
      <div id="business-table-settings" hidden={!settingsOpen}>
        {settingsOpen && <TableSettings settings={settings} onChange={changeSettings} accent={scene.accent} virtual={!!transfer.scroll}
          worksheet={worksheet} resetOrder={() => setOrder([])} demoMove={demoMove}
          pageSize={query.pageSize} onPageSizeChange={pageSize => changeQuery({ ...query, page: 1, pageSize })} onShowEmpty={showEmpty}
          nameLabel={fields.find(field => field.key === "name")!.label}
          timeLabel={fields.find(field => field.key === "time")!.label}>
          {worksheet && <SheetSettings value={sheetEditing} change={next => {
            if (!next && blockDraftReset()) return;
            setSheetEditing(next);
          }} simulate={() => setFailNext(!failNext)} fail={failNext} />}
          <AnalysisSettings key={sceneKey} sceneKey={sceneKey} options={analysis} availableFields={availableFields}
            onChange={next => setAnalysis(prev => ({ ...prev, [sceneKey]: next }))} />
          <AccessSettings sceneKey={sceneKey} fields={fields} options={access} onChange={changeAccess} />
          <GovernanceSettings value={controls} user={user} change={next => {
            if (controls.enabled !== next.enabled && blockDraftReset()) return;
            updateControls(next);
          }} switchUser={next => {
            if (blockDraftReset()) return;
            updateControls({ ...controls, userId: next.id });
            changeAccess({ ...access, role: next.role, permissions: presetPermissions(sceneKey, next.role, access.actions) });
          }} />
          <WorkflowSettings value={workflow} role={access.role} permissions={access.permissions}
            change={next => {
              if ((workflow.softDelete !== next.softDelete || workflow.versionCheck !== next.versionCheck) && blockDraftReset()) return;
              setWorkflows(previous => ({ ...previous, [sceneKey]: next }));
            }} simulation={simulation} simulate={simulate} />
          <ExcelSettings options={transfer} fields={availableFields} enabled={settings.allowExcel}
            summary={analysis.summary} showSummary={analysis.showSummary} change={next => {
            if (!!transfer.sample !== !!next.sample) {
              if (blockDraftReset()) return;
              if (!empty) changeQuery({ ...initialQuery, pageSize: query.pageSize });
            }
            setTransfers(prev => ({ ...prev, [sceneKey]: next }));
          }} />
        </TableSettings>}
      </div>
    </section>
    <section className={panelClass + " p-3 sm:p-5"} aria-label={scene.brand + scene.title}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-app-divider pb-3 text-sm">
        <div className="flex items-center gap-2"><CommonIcon name={scene.icon} size={19} color="currentColor" />
          <strong className="text-app-heading">{scene.brand}</strong><span className="text-app-secondary">／ {scene.area}</span>
        </div>
        <span className="text-xs text-app-secondary">{scene.description}</span>
      </div>
      <Suspense fallback={<div className="flex items-center gap-3 p-6" role="status"><Spin size="small" />正在载入工作表</div>}>
        {worksheet ? <WorksheetTable key={dataKey} {...props} />
          : <BusinessTable key={dataKey} {...props} />}
      </Suspense>
    </section>
    <section className={panelClass + " grid gap-3 p-4 sm:p-5"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-lg font-semibold text-app-heading"><WorkbenchText>直接用在你的项目里</WorkbenchText></h2>
        <PresetButton code={() => snippet || buildSnippet(engine, props)} disabled={sheetPending} group={engine} title={engine} summary={scene.title}
          params={presetData}>
          <Button type="primary" disabled={sheetPending} icon={<CommonIcon name="copy" size={16} color="currentColor" />} onClick={copy}>复制当前配置</Button>
        </PresetButton>
      </div>
      <p className="m-0 text-sm text-app-secondary">{scene.title} · {engine} · {rows.filter(row => !row.deletedAt).length} 条记录</p>
      {access.permissions.attachments && rows.some(row => row.attachments?.some(file => !file.url || file.url.startsWith("blob:"))) &&
        <p className="m-0 text-sm text-app-secondary">复制时会保留本地附件的名称和大小。要在新页面预览或下载原件，请提供已上传文件的网址。</p>}
      <details open={codeOpen} onToggle={event => setCodeOpen(event.currentTarget.open)}>
        <summary className="cursor-pointer text-sm text-app-link">查看 React 示例代码</summary>
        {codeOpen && <pre className="mt-3 max-h-96 max-w-full overflow-auto rounded-lg bg-app-page p-3 text-xs leading-relaxed"><code>{snippet}</code></pre>}
      </details>
    </section>
  </main>;
}
