import { useState, type FormEvent } from "react";
import { canManage, isFinancial, isSuper, type GovernanceContext, type GovernanceCommand } from "./governance";
import type { TableField } from "./types";

export interface ManagerProps {
  ctx: GovernanceContext;
  run: (command: GovernanceCommand) => Promise<boolean>;
}

const kinds = { text: "文字", number: "数字", money: "金额", date: "日期时间", select: "下拉选项" };
function Definition({ ctx, run, field }: ManagerProps & { field?: TableField }) {
  const [type, setType] = useState<TableField["type"]>(field?.type ?? "text");
  const [confirm, setConfirm] = useState(false);
  const rename = !field || canManage(ctx, "rename", field);
  const configure = !field || canManage(ctx, "configure", field);
  const [backfill, setBackfill] = useState(false);
  const [fillMissing, setFillMissing] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const key = field?.key ?? value("key");
    if (!field && ctx.fields.some(f => f.key === key)) {
      event.currentTarget.querySelector("input")?.setCustomValidity("标识已存在，请更换标识");
      event.currentTarget.reportValidity();
      return;
    }
    void run({ type: "field", field: { key, label: value("label"), type,
      options: configure ? value("options").split(/[,，、\n]/) : field?.options,
      required: configure ? form.has("required") : field?.required,
      defaultValue: configure ? value("defaultValue") : field?.defaultValue }, backfill: configure && backfill });
  }
  if (field?.archived) return <div className="bt-gov-card">
    <p>原有记录和字段标识均已保留，恢复后重新显示此列。</p>
    {ctx.features.backfill && <label>归档期间新增记录的补填值
      <input value={fillMissing} onChange={e => setFillMissing(e.target.value)} placeholder={field.options?.join(" / ") || "留空则不补填"} />
    </label>}
    {canManage(ctx, "restore", field) && <button type="button"
      onClick={() => void run({ type: "restore", field: field.key, fillMissing: fillMissing.trim() })}>恢复字段</button>}
  </div>;
  return <form className="bt-gov-stack" onSubmit={submit}>
    <div className="bt-gov-grid">
      <label>字段标识<input name="key" defaultValue={field?.key} readOnly={!!field} placeholder="如 orderState" required
        onInput={event => event.currentTarget.setCustomValidity("")} /></label>
      <label>显示名称<input name="label" defaultValue={field?.label} placeholder="如订单状态" readOnly={!rename} required /></label>
      <label>字段类型<select value={type} disabled={!!field && (!configure || !ctx.features.changeType)}
        onChange={e => setType(e.target.value as TableField["type"])}>
        {Object.entries(kinds).map(([key, label]) => <option key={key} value={key}
          disabled={key === "money" && !isSuper(ctx.user) && !(field && isFinancial(field))}>{label}</option>)}
      </select></label>
      <label>默认值<input name="defaultValue" disabled={!configure} placeholder={type === "date" ? "2026-12-01" : "可留空"}
        defaultValue={field?.defaultValue} /></label>
    </div>
    {type === "select" && <label>选项（用逗号或换行分隔）<textarea name="options" required disabled={!configure}
      defaultValue={field?.options?.join("，")} placeholder="待发货，已发货，已完成" /></label>}
    {configure && <div className="bt-gov-line">
      <label><input type="checkbox" name="required" defaultChecked={field?.required} />必填</label>
      {ctx.features.backfill && <label><input type="checkbox" checked={backfill}
        onChange={e => setBackfill(e.target.checked)} />用默认值补填历史空值</label>}
    </div>}
    <small>改名保留字段标识和历史数据。修改类型、必填规则或选项会先校验已有记录。</small>
    <div className="bt-dialog-actions">
      {field && canManage(ctx, "archive", field) && <button type="button" onClick={() => setConfirm(true)}>归档字段</button>}
      {(rename || configure) && <button className="bt-dialog-primary" type="submit">{field ? "保存字段" : "新增字段"}</button>}
    </div>
    {confirm && field && <div className="bt-gov-card" role="alert">
      确认归档「{field.label}」？表格和导出将隐藏此列，历史值保留。
      <div className="bt-dialog-actions"><button type="button" onClick={() => setConfirm(false)}>取消</button>
        <button type="button" onClick={() => void run({ type: "archive", field: field.key })}>确认归档</button></div>
    </div>}
  </form>;
}

export function FieldManager({ ctx, run }: ManagerProps) {
  const fields = ctx.fields.filter(field => field.archived ? canManage(ctx, "restore", field)
    : canManage(ctx, "rename", field) || canManage(ctx, "configure", field) || canManage(ctx, "archive", field));
  const add = canManage(ctx, "add");
  const [key, choose] = useState(fields[0]?.key ?? "");
  const field = fields.find(f => f.key === key) ?? (add ? undefined : fields[0]);
  if (!add && !field) return <p>当前账号没有可管理的字段，可在「授权管理」申请所需权限。</p>;
  return <>
    <label>管理对象<select value={field?.key ?? ""} onChange={e => choose(e.target.value)}>
      {add && <option value="">＋ 新增字段</option>}
      {fields.map(f => <option key={f.key} value={f.key}>{f.archived ? "已归档 · " : ""}{f.label}（{f.key}）</option>)}
    </select></label>
    <Definition key={(field?.key ?? "") + String(field?.archived)} field={field} ctx={ctx} run={async command => {
      const saved = await run(command);
      if (saved && command.type === "field") choose(command.field.key);
      return saved;
    }} />
  </>;
}
