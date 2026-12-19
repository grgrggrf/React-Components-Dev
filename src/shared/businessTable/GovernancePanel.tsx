import { useState, type FormEvent } from "react";
import { TableModal } from "./RecordDialog";
import { FieldManager, type ManagerProps } from "./FieldManager";
import { grantModes, grantRights, grantStatus, isAdmin, isFinancial, isSuper, recipients, rightEnabled, units } from "./governance";
import type { GovernanceCommand, GrantInput, TableGrant } from "./governance";
import type { TableAuthority } from "./useGovernance";
import "./governance.css";

const displayTime = (time: number) => new Date(time).toLocaleString();
const inputTime = (time: number) => new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 19);
const list = <T extends object,>(object: T) => Object.keys(object) as (keyof T & string)[];

function GrantForm({ ctx, run }: ManagerProps) {
  const { features: f, user, users } = ctx;
  const direct = isSuper(user);
  const modes = list(grantModes).filter(key => f[key] && (direct || key !== "emergency"));
  const rights = list(grantRights).filter(key => rightEnabled(f, key));
  const [selectedMode, setMode] = useState(modes[0]);
  const [selectedRight, setRight] = useState(rights[0]);
  const mode = modes.includes(selectedMode) ? selectedMode : modes[0];
  const right = rights.includes(selectedRight) ? selectedRight : rights[0];
  const eligible = users.filter(u => !isSuper(u));
  const multiple = f.bulk && mode !== "emergency";
  const fields = ctx.fields.filter(field => field.key !== "id" && (f.financial || !isFinancial(field))
    && !!field.archived === (right === "restore") && (!field.derive && !field.readonly || right === "view" || right === "export"));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const input: GrantInput = {
      right, field: value("field"), reason: value("reason"), mode,
      users: direct ? form.getAll("users").map(String) : [user.id],
      rows: value("rows").split(/[\s,，、]+/).filter(Boolean),
      backup: value("backup") || undefined,
      duration: Object.fromEntries(list(units).map(key => [key, Number(value(key))])),
      start: value("start") ? Date.parse(value("start")) : undefined,
      end: value("end") ? Date.parse(value("end")) : undefined,
    };
    void run({ type: direct ? "grant" : "request", input });
  }
  if (!mode || !right) return <p>请至少开启一种权限和一种授权期限。</p>;
  return <form onSubmit={submit} className="bt-gov-stack">
    <div className="bt-gov-grid">
      <label>权限<select value={right} onChange={e => setRight(e.target.value as GrantInput["right"])}>
        {rights.map(key => <option key={key} value={key}>{grantRights[key]}</option>)}
      </select></label>
      <label>授权方式<select value={mode} onChange={e => setMode(e.target.value as GrantInput["mode"])}>
        {modes.map(key => <option key={key} value={key}>{grantModes[key]}</option>)}
      </select></label>
    </div>
    {right !== "add" && <label>目标字段<select key={right} name="field" required defaultValue="">
      <option disabled value="">选择字段</option>
      {fields.map(field => <option key={field.key} value={field.key}>{field.label} · {field.key}</option>)}
    </select></label>}
    {right === "edit" && f.record && <label>限定记录编号<input name="rows" placeholder="留空表示整列，多个编号用逗号分隔" /></label>}
    {direct && (multiple ? <div className="bt-gov-card"><strong>授权对象</strong><div className="bt-gov-line">
      {eligible.map(u => <label key={u.id}><input name="users" value={u.id} type="checkbox" />{u.name} · {u.role}</label>)}
    </div></div> : <label>{mode === "emergency" ? "主负责人" : "授权对象"}<select name="users" required defaultValue="">
      <option disabled value="">请选择</option>
      {eligible.map(u => <option key={u.id} value={u.id}>{u.name} · {u.role} · {u.id}</option>)}
    </select></label>)}
    {mode === "emergency" && <div className="bt-gov-card">
      {f.backup && <label>备用负责人<select name="backup"><option value="">不设置</option>
        {eligible.map(u => <option key={u.id} value={u.id}>{u.name} · {u.role}</option>)}
      </select></label>}
      <small>仅实际激活人获得权限。{f.dual ? "两位非受益管理员分别复核后开始计时。" : "激活成功后开始计时。"}</small>
    </div>}
    {(mode === "timed" || mode === "emergency") && <div className="bt-gov-duration">
      {list(units).map(key => <label key={key}>{units[key]}<input type="number" name={key} min={0} step={1}
        placeholder="0" defaultValue={key === "minutes" ? 15 : undefined} /></label>)}
    </div>}
    {mode === "scheduled" && <div className="bt-gov-grid">
      <label>生效时间<input name="start" type="datetime-local" step="1" required defaultValue={inputTime(ctx.now)} /></label>
      <label>结束时间<input name="end" type="datetime-local" step="1" required defaultValue={inputTime(ctx.now + 3600000)} /></label>
    </div>}
    <label>原因{!f.reason && "（可选）"}<input name="reason" maxLength={200} required={f.reason} placeholder="如核对异常订单" /></label>
    <div className="bt-dialog-actions"><button className="bt-dialog-primary" type="submit">
      {direct ? mode === "emergency" ? "创建应急预授权" : "确认授权" : "提交申请"}
    </button></div>
  </form>;
}

function GrantCard({ ctx, run, grant: g }: ManagerProps & { grant: TableGrant }) {
  const { features: f, user } = ctx;
  const status = grantStatus(ctx, g);
  const owner = isSuper(user);
  const name = (id: string) => ctx.users.find(u => u.id === id)?.name ?? id;
  const [action, setAction] = useState<"adjust" | "revoke" | "activate">();
  const [verified, setVerified] = useState(false);
  const verify = g.verification || f.verification;
  const live = status === "生效中" || status === "未生效";
  const revocable = owner && f.revoke && g.issuer && !["已撤销", "已过期", "已驳回"].includes(status);
  const activate = status === "待激活" && (g.users.includes(user.id) || f.backup && g.backup === user.id);
  const request = owner && f.approval && g.status === "申请中" && status !== "已过期";
  async function send(command: GovernanceCommand) {
    if (await run(command)) { setAction(undefined); setVerified(false); }
  }
  return <article className="bt-gov-card">
    <div className="bt-gov-line"><strong>{grantRights[g.right]} · {ctx.fields.find(field => field.key === g.field)?.label ?? "本表"}</strong>
      <span className="bt-gov-status">{status}</span></div>
    <span>{g.users.map(name).join("、")}{g.backup && " · 备用 " + name(g.backup)}
      {g.activatedBy && " · 激活人 " + name(g.activatedBy)} · {grantModes[g.mode]}</span>
    {g.rows?.length ? <small>仅记录 {g.rows.join("、")}</small> : null}
    <small>{g.start ? displayTime(g.start) : g.mode === "emergency" ? "激活后" : "批准后"}
      {g.end ? " 至 " + displayTime(g.end) : g.duration && list(units).map(key => g.duration?.[key] ? " " + g.duration[key] + units[key] : "")}</small>
    {g.reason && <small>原因 · {g.reason}</small>}
    {g.issuer && <small>授权人 · {name(g.issuer)}{g.dual && " · 复核 " + (g.reviewers?.length ?? 0) + "/2"}</small>}
    <div className="bt-gov-line">
      {request && <>
        {status === "申请中" && <button type="button" onClick={() => void send({ type: "approve", id: g.id })}>批准申请</button>}
        <button type="button" onClick={() => void send({ type: "reject", id: g.id })}>驳回</button></>}
      {activate && <button type="button" onClick={() => setAction("activate")}>激活应急授权</button>}
      {status === "待复核" && f.dual && isAdmin(user) && !recipients(g).includes(user.id) && !g.reviewers?.includes(user.id) &&
        <button type="button" onClick={() => void send({ type: "review", id: g.id })}>确认复核</button>}
      {live && owner && f.adjust && !!g.end && <button type="button" onClick={() => setAction("adjust")}>调整期限</button>}
      {revocable && <button type="button" onClick={() => setAction("revoke")}>撤销</button>}
    </div>
    {action === "adjust" && live && owner && f.adjust && !!g.end && <form className="bt-gov-line" onSubmit={event => {
      event.preventDefault();
      void send({ type: "adjust", id: g.id, end: Date.parse(String(new FormData(event.currentTarget).get("end"))) });
    }}>
      <label>新结束时间<input type="datetime-local" required step="1" name="end" defaultValue={inputTime(g.end)} /></label>
      <button type="submit">保存期限</button></form>}
    {action === "revoke" && revocable && <button type="button" onClick={() => void send({ type: "revoke", id: g.id })}>确认立即撤销本次授权</button>}
    {action === "activate" && activate && <div className="bt-gov-line">
      {verify && <label><input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} />本人确认应急接管{!ctx.adapter && "（模拟验证）"}</label>}
      <button type="button" disabled={verify && !verified} onClick={() => void send({ type: "activate", id: g.id, confirmed: verified })}>确认激活</button>
    </div>}
    {action && <button type="button" onClick={() => setAction(undefined)}>取消</button>}
  </article>;
}

export default function GovernancePanel({ authority, mode, close }: {
  authority: TableAuthority; mode: "fields" | "grants"; close: () => void;
}) {
  const { ctx, busy } = authority;
  const { features: f, user, state } = ctx;
  const [tab, select] = useState("list");
  const [error, setError] = useState("");
  const [notice, notify] = useState("");
  const owner = isSuper(user);
  const create = owner ? f.direct : f.requests;
  const grants = state.grants.filter(g => owner || recipients(g).includes(user.id) ||
    (g.status === "待复核" && f.dual && isAdmin(user)));
  const log = f.history && tab === "history" ? state.log.filter(entry => owner || entry.recipients.includes(user.id)) : [];
  async function run(command: GovernanceCommand) {
    setError(""); notify("");
    try {
      await authority.execute(command);
      if (mode === "grants") select("list");
      notify("操作已保存");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失败，请重试");
      return false;
    }
  }
  return <TableModal title={mode === "fields" ? "字段管理" : "授权管理"} onClose={close} busy={busy}>
    <fieldset className="bt-gov-stack" disabled={busy}>
      <small>{user.name} · {user.role} · {ctx.adapter ? "服务端同步" : "本地模拟"}</small>
      {mode === "fields" ? <FieldManager ctx={ctx} run={run} /> : <>
        <nav className="bt-gov-line">{[["list", "授权与审批"], ...(create ? [["new", owner ? "新增授权" : "申请权限"]] : []),
          ...(f.history ? [["history", "授权日志"]] : [])].map(([key, label]) => <button type="button" key={key}
            className={key === tab ? "bt-dialog-primary" : ""} onClick={() => { select(key); setError(""); notify(""); }}>{label}</button>)}</nav>
        {tab === "new" && create && <GrantForm ctx={ctx} run={run} />}
        {tab === "list" && (grants.length ? grants.map(grant => <GrantCard key={grant.id} grant={grant} ctx={ctx} run={run} />)
          : <p>尚无授权或申请记录。</p>)}
        {tab === "history" && f.history && <>
          {log.map((entry, i) =>
            <article className="bt-gov-card" key={i}><small>{displayTime(entry.time)} · {entry.actor}</small>{entry.message}</article>)}
          {!log.length && <small>尚无授权日志。</small>}
        </>}
      </>}
      {error && <p className="bt-dialog-error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </fieldset>
  </TableModal>;
}
