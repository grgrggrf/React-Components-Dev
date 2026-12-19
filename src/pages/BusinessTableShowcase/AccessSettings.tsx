import { Button, Checkbox, Input } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { TableFieldAccess, TableMask, TablePermissions, TableRowAction } from "../../uiComponents/BusinessTable/types";
import { tableAccess } from "../../shared/businessTable/access";
import { initialAccess, presetPermissions, roles, type AccessOptions } from "./accessPresets";
import type { SceneKey } from "./scenes";
import type { TableField } from "../../shared/businessTable/types";

const operations = [
  ["detail", "详情与展开"], ["create", "新增"], ["edit", "编辑"], ["delete", "删除"], ["batch", "批量操作"],
  ["attachments", "附件"], ["importExcel", "导入 Excel"], ["exportExcel", "导出 Excel"], ["reveal", "查看脱敏原文"],
  ["audit", "查看日志"], ["restore", "恢复记录"],
] as const;
const modes = [
  { value: "edit", label: "遵循字段定义" }, { value: "readonly", label: "只读" }, { value: "hidden", label: "不可见" },
  { value: "phone", label: "手机号脱敏" }, { value: "name", label: "姓名脱敏" }, { value: "email", label: "邮箱脱敏" },
  { value: "partial", label: "仅留首尾" }, { value: "full", label: "全部遮盖" },
];
const grid = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] items-end gap-3";
const labelClass = "grid min-w-0 gap-1.5 text-sm text-app-secondary";

function select(label: string, value: string, options: { label: string; value: string }[], change: (next: string) => void) {
  return <div className={labelClass}><span>{label}</span>
    <DropdownSelect appearance="theme" animation="none" aria-label={label} options={options} value={value}
      onChange={v => { if (v !== undefined) change(v); }} />
  </div>;
}

export function AccessSettings({ sceneKey, options, onChange, fields }: {
  fields: TableField[];
  sceneKey: SceneKey;
  options: AccessOptions;
  onChange: (options: AccessOptions) => void;
}) {
  const { actions, permissions, role } = options;
  const states = fields.find(f => f.key === "state")!.options!.map(value => ({ value, label: value }));
  const access = tableAccess(fields, permissions);
  const allowed = permissions.actions ?? actions.map(a => a.key);
  const update = (patch: Partial<TablePermissions>) => onChange({ ...options, permissions: { ...permissions, ...patch } });
  function setField(key: string, value: string) {
    const mode: TableFieldAccess = value === "edit" || value === "readonly" || value === "hidden" ? value : { mask: value as TableMask };
    update({ fields: { ...permissions.fields, [key]: mode } });
  }
  function add(print = false) {
    let n = actions.length + 1;
    while (actions.some(a => a.key === "custom-" + n)) n++;
    const key = "custom-" + n;
    const action: TableRowAction = print ? { key, label: "打印", print: true } :
      { key, label: "更新状态", field: "state", from: states[0].value, to: states[1].value, confirm: "确认更新这条记录的状态？" };
    onChange({ ...options, actions: [...actions, action], permissions: { ...permissions, actions: [...allowed, key] } });
  }
  return <section className="grid min-w-0 gap-3 rounded-lg border border-app-border p-3" aria-label="表格权限">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="text-sm text-app-heading">权限与自定义操作</strong>
      <Button size="small" type="link" onClick={() => onChange(initialAccess(sceneKey))}>恢复权限与按钮</Button>
    </div>
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="角色预设">
      {roles.map(r => <Button key={r} aria-label={r} aria-pressed={r === role} type={r === role ? "primary" : "default"}
        onClick={() => onChange({ ...options, role: r, permissions: presetPermissions(sceneKey, r, actions) })}>{r}</Button>)}
      <span className="text-xs text-app-secondary">切换预设会重置本分类的权限，保留按钮配置。</span>
    </div>
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {operations.map(([key, label]) => <Checkbox key={key} checked={permissions[key]} onChange={e => update({ [key]: e.target.checked })}>{label}</Checkbox>)}
    </div>
    {!access.canCreate && (permissions.create || permissions.importExcel) &&
      <p className="m-0 text-xs text-app-secondary">有必填字段受限，已暂停新增和导入。恢复这些字段的编辑权限后即可使用。</p>}
    <details className="border-t border-app-divider pt-3">
      <summary className="cursor-pointer text-sm text-app-link">字段权限与脱敏 · {access.locked.size} 个受限字段</summary>
      <div className={grid + " mt-3"}>{fields.filter(f => f.key !== "id" && !f.archived).map(f => {
        const mode = permissions.fields?.[f.key] ?? "edit";
        return <div key={f.key}>{select(f.label, typeof mode === "string" ? mode : mode.mask, modes, v => setField(f.key, v))}</div>;
      })}</div>
      <p className="mb-0 mt-2 text-xs text-app-secondary">脱敏字段只读，查看原文仅在弹窗中生效。计算列依赖的字段受保护时，计算结果也会隐藏。</p>
    </details>
    <div className="flex flex-wrap items-center gap-2 border-t border-app-divider pt-3">
      <strong className="mr-auto text-sm text-app-heading">自定义行操作</strong>
      <Button size="small" onClick={() => add()}>添加状态按钮</Button>
      <Button size="small" onClick={() => add(true)}>添加打印按钮</Button>
    </div>
    {actions.map(action => {
      const enabled = allowed.includes(action.key);
      function change(patch: Partial<TableRowAction>) {
        onChange({ ...options, actions: actions.map(a => a.key === action.key ? { ...a, ...patch } : a) });
      }
      return <div key={action.key} className="grid min-w-0 gap-3 rounded-lg bg-app-page p-3">
        <div className={grid}>
          <label className={labelClass}>按钮文字<Input value={action.label} maxLength={20} onChange={e => change({ label: e.target.value })} /></label>
          {!action.print && <>
            {select("显示条件", String(action.from ?? "*"), [{ value: "*", label: "全部状态" }, ...states],
              v => change({ from: v === "*" ? undefined : v }))}
            {select("执行后状态", String(action.to), states, v => change({ to: v }))}
          </>}
          <label className={labelClass}>确认提示<Input placeholder="留空直接执行" value={action.confirm ?? ""} onChange={e => change({ confirm: e.target.value })} /></label>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Checkbox checked={enabled} onChange={e => update({ actions: e.target.checked ? [...allowed, action.key] : allowed.filter(k => k !== action.key) })}>允许执行</Checkbox>
          <Checkbox checked={!!action.danger} onChange={e => change({ danger: e.target.checked })}>危险操作</Checkbox>
          {enabled && !access.permits(action) && <span className="text-xs text-app-secondary">字段或详情权限受限，已隐藏该按钮</span>}
          <Button type="link" danger size="small" onClick={() => onChange({ ...options, actions: actions.filter(a => a.key !== action.key),
            permissions: { ...permissions, actions: allowed.filter(k => k !== action.key) } })}>移除按钮</Button>
        </div>
      </div>;
    })}
  </section>;
}
