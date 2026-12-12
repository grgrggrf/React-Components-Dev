import { Button, Checkbox, Input, InputNumber } from "antd";
import type { TablePermissions, TableWorkflow } from "../../uiComponents/BusinessTable/types";

const switches = [
  ["audit", "记录操作日志"], ["softDelete", "软删除与回收站"],
  ["versionCheck", "并发版本校验"], ["batchResults", "批量结果与失败重试"],
] as const;

export function WorkflowSettings({ value, permissions, role, change, simulation, simulate }: {
  value: TableWorkflow;
  permissions: TablePermissions;
  role: string;
  change: (next: TableWorkflow) => void;
  simulation?: "conflict" | "partial";
  simulate: (mode?: "conflict" | "partial") => void;
}) {
  return <section aria-label="数据操作设置" className="grid min-w-0 gap-3 rounded-lg border border-app-border p-3">
    <strong className="text-sm text-app-heading">操作记录与数据保护</strong>
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {switches.map(([key, label]) => <Checkbox key={key} checked={!!value[key]} onChange={e => {
        change({ ...value, [key]: e.target.checked }); simulate();
      }}>{label}</Checkbox>)}
    </div>
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid min-w-0 gap-1 text-sm text-app-secondary">操作人
        <Input value={value.operator ?? ""} placeholder={role} maxLength={40} allowClear onChange={e => change({ ...value, operator: e.target.value })} />
      </label>
      {value.audit && <label className="grid gap-1 text-sm text-app-secondary">本地日志上限
        <InputNumber min={1} max={5000} precision={0} value={value.logLimit} onChange={logLimit => change({ ...value, logLimit: logLimit ?? 200 })} />
      </label>}
    </div>
    {!value.softDelete && <p className="m-0 text-sm text-app-secondary">关闭软删除后，新删除的记录无法恢复。已有回收站记录在重新开启后可见。</p>}
    <div className="flex flex-wrap items-center gap-2 border-t border-app-divider pt-3">
      <span className="text-sm text-app-secondary">仅用于演示</span>
      <Button disabled={!value.versionCheck || !permissions.edit} aria-pressed={simulation === "conflict"}
        type={simulation === "conflict" ? "primary" : "default"}
        onClick={() => simulate(simulation === "conflict" ? undefined : "conflict")}>模拟编辑冲突</Button>
      <Button disabled={!value.batchResults || !permissions.batch} aria-pressed={simulation === "partial"}
        type={simulation === "partial" ? "primary" : "default"}
        onClick={() => simulate(simulation === "partial" ? undefined : "partial")}>模拟部分失败</Button>
    </div>
    <p className="m-0 text-xs text-app-secondary" role="status">
      {simulation === "conflict" ? "编辑一条记录并保存，模拟另一位同事先提交了修改。" :
        simulation === "partial" ? "勾选多条记录并执行批量操作，首条将失败一次，可单独重试。" :
        "模拟仅生效一次，点击已选按钮可取消。复制组件不会包含模拟故障。"}
    </p>
  </section>;
}
