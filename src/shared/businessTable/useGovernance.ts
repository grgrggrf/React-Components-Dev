import { useRequest } from "../network/context";
import { useEffect, useMemo, useRef, useState } from "react";
import { activeGrants, type GovernanceCommand, type GovernanceContext, type GovernanceSnapshot, type GovernanceState } from "./governance";
import { changeGrants, resolvePolicy } from "./grantPolicy";
import { changeFields } from "./fieldManagement";
import { tableAccess } from "./access";
import type { BusinessTableProps, TableField, TableRecord } from "./types";

export interface TableAuthority {
  ctx: GovernanceContext;
  execute: (command: GovernanceCommand) => Promise<void>;
  assertFresh: () => void;
  busy: boolean;
  signature: string;
  exportAccess: ReturnType<typeof tableAccess>;
  clockOffset: number;
}

function checkSnapshot(value: GovernanceSnapshot, tableId: string) {
  if (value.state.tableId !== tableId || !value.user?.id || !Number.isFinite(value.serverTime)
    || !Array.isArray(value.fields) || !value.permissions) throw new Error("授权快照与当前表格不匹配");
  return { value, offset: value.serverTime - Date.now() };
}

export function useGovernance(props: BusinessTableProps, rows: TableRecord[], setLocal: (next: TableRecord[]) => void) {
  const config = props.governance;
  const adapter = config?.adapter;
  const tableId = config?.tableId ?? "";
  const scope = JSON.stringify([tableId, config?.user.id, config?.user.role]);
  const [data, setData] = useState<{ state: GovernanceState; fields?: TableField[] }>();
  const [remote, setRemote] = useState<{ scope: string; adapter: typeof adapter; value?: GovernanceSnapshot; offset?: number; error?: string }>();
  const run = useRequest();
  const [version, retry] = useState(0);
  const [busy, setBusy] = useState(false);
  const writing = useRef<AbortController | null>(null);
  const [time, tick] = useState(() => Date.now());
  const sync = config?.features.sync ? Math.max(5, config.syncSeconds || 30) : 0;
  const current = remote?.scope === scope && adapter && remote.adapter === adapter ? remote : undefined;
  const snapshot = current?.value;
  const offset = current?.offset ?? 0;
  const local = data?.state.tableId === tableId ? data : undefined;
  const controlled = props.governanceState?.tableId === tableId ? props.governanceState : undefined;
  const state = useMemo(() => snapshot?.state ?? controlled ?? local?.state ?? { tableId, grants: [], log: [] },
    [snapshot, controlled, local, tableId]);
  const fields = useMemo(() => snapshot ? snapshot.fields.map(f => ({
    ...f, derive: props.fields.find(def => def.key === f.key)?.derive,
  })) : props.onFieldsChange ? props.fields : local?.fields ?? props.fields, [snapshot, props.fields, props.onFieldsChange, local]);
  const ctx = useMemo<GovernanceContext | undefined>(() => config && ({
    ...config, state, fields, user: snapshot?.user ?? config.user, users: snapshot?.users ?? config.users,
    permissions: snapshot?.permissions ?? props.permissions, now: time + offset,
  }), [config, state, fields, snapshot, props.permissions, time, offset]);
  const policy = useMemo(() => ctx && resolvePolicy(ctx), [ctx]);
  const exportAccess = useMemo(() => policy && tableAccess(fields, { fields: policy.exportModes }), [fields, policy]);
  const signature = useMemo(() => ctx ? JSON.stringify([policy?.permissions, policy?.exportModes,
    activeGrants(ctx).map(g => g.id).sort(), fields]) : "", [ctx, fields, policy]);

  useEffect(() => {
    if (!adapter || busy) return;
    let request: AbortController | undefined;
    async function load() {
      if (!adapter || request || writing.current) return;
      const controller = new AbortController();
      request = controller;
      try {
        const result = checkSnapshot(await run("读取授权", s => adapter.load(tableId, s), {signal:controller.signal, read:true}), tableId);
        if (!controller.signal.aborted && !writing.current) {
          setRemote({ scope, adapter, ...result });
          tick(Date.now());
        }
      } catch (error) {
        if (!controller.signal.aborted && !writing.current) setRemote({ scope, adapter,
          error: error instanceof Error ? error.message : "权限同步失败" });
      } finally { request = undefined; }
    }
    void load();
    const timer = sync ? window.setInterval(load, sync * 1000) : undefined;
    if (sync) window.addEventListener("focus", load);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [adapter, scope, sync, tableId, version, busy, run]);

  useEffect(() => () => { writing.current?.abort(); writing.current = null; }, [adapter, scope]);
  // 只在权限边界唤醒表格，逐秒倒计时由提示条自己刷新。
  useEffect(() => {
    if (!config || !state.grants.length) return;
    const now = time + offset;
    let next = Infinity;
    for (const g of state.grants) {
      if (g.start && g.start > now) next = Math.min(next, g.start);
      if (g.end && g.end > now) next = Math.min(next, g.end);
    }
    const wake = () => tick(Date.now());
    const timer = Number.isFinite(next) ? window.setTimeout(wake, Math.min(2147483647, Math.max(1, next - offset - Date.now()))) : undefined;
    window.addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [config, state, time, offset]);

  function assertFresh() {
    if (!ctx) return;
    if (writing.current) throw new Error("权限正在更新，请稍后再试");
    const now = Date.now() + offset;
    if (activeGrants(ctx).map(g => g.id).join() !== activeGrants({ ...ctx, now }).map(g => g.id).join()) {
      tick(Date.now());
      throw new Error("授权已变化，草稿已保留，请核对权限后再提交");
    }
  }
  async function execute(command: GovernanceCommand) {
    if (!ctx || writing.current) throw new Error("请等待本次操作完成");
    const controller = new AbortController();
    writing.current = controller;
    setBusy(true);
    try {
      if (adapter) {
        const result = checkSnapshot(await run("保存授权", s => adapter.execute(tableId, command, s), {signal:controller.signal}), tableId);
        controller.signal.throwIfAborted();
        setRemote({ scope, adapter, ...result });
      } else {
        const latest = { ...ctx, now: Date.now() };
        if ("input" in command && command.input.rows?.length) {
          const ids = new Set(rows.filter(row => !row.deletedAt).map(row => row.id));
          const unknown = command.input.rows.find(id => !ids.has(id));
          if (unknown) throw new Error("找不到该记录，请核对编号 " + unknown);
        }
        const result = "field" in command ? changeFields(latest, command, rows, props)
          : { fields: ctx.fields, rows, state: changeGrants(latest, command) };
        if (result.rows !== rows) {
          if (props.rows && !props.onRowsChange) throw new Error("受控记录需要提供 onRowsChange 才能更新历史数据");
          await props.onRowsChange?.(result.rows);
          controller.signal.throwIfAborted();
          if (!props.rows) setLocal(result.rows);
        }
        setData({ state: result.state, fields: result.fields !== ctx.fields ? result.fields : local?.fields });
        if (result.fields !== ctx.fields) props.onFieldsChange?.(result.fields);
        props.onGovernanceChange?.(result.state);
      }
      tick(Date.now());
    } finally {
      if (writing.current === controller) writing.current = null;
      setBusy(false);
    }
  }
  const error = config && props.source && !adapter ? "远端表格启用授权时需提供 governance.adapter" : current?.error;
  const authority: TableAuthority | undefined = ctx && exportAccess && { ctx, execute, busy, signature, assertFresh, exportAccess, clockOffset: offset };
  return { authority, error, loading: !!adapter && !snapshot, retry: () => retry(n => n + 1),
    fields: policy?.fields ?? fields, permissions: policy?.permissions ?? props.permissions };
}
