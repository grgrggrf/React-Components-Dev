import { Checkbox, InputNumber } from "antd";
import { featureGroups, type GovernanceFeatures, type TablePrincipal } from "../../shared/businessTable/governance";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { identities, type GovernanceOptions } from "./governancePresets";

export function GovernanceSettings({ value, user, change, switchUser }: {
  value: GovernanceOptions;
  user: TablePrincipal;
  change: (next: GovernanceOptions) => void;
  switchUser: (next: TablePrincipal) => void;
}) {
  return <section aria-label="字段与授权设置" className="grid min-w-0 gap-3 rounded-lg border border-app-border p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="text-sm text-app-heading">字段管理与授权</strong>
      <Checkbox checked={value.enabled} onChange={e => change({ ...value, enabled: e.target.checked })}>启用授权模块</Checkbox>
    </div>
    {value.enabled && <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid min-w-0 flex-1 gap-1 text-sm text-app-secondary">模拟登录用户
          <DropdownSelect appearance="theme" animation="none" aria-label="模拟登录用户" value={user.id}
            options={identities.map(u => ({ value: u.id, label: u.name + " · " + u.role + " · " + u.id }))}
            onChange={id => { const target = identities.find(u => u.id === id); if (target) switchUser(target); }} />
        </div>
        {value.features.reminder && <label className="grid gap-1 text-sm text-app-secondary">提前提醒（秒）
          <InputNumber min={1} precision={0} value={value.reminderSeconds} onChange={n => n && change({ ...value, reminderSeconds: n })} /></label>}
        {value.features.sync && <label className="grid gap-1 text-sm text-app-secondary">远端同步间隔（秒）
          <InputNumber min={5} precision={0} value={value.syncSeconds} onChange={n => n && change({ ...value, syncSeconds: n })} /></label>}
      </div>
      <small className="text-app-secondary">超级管理员可在表格「授权管理」指定用户，切换账号可查看授权结果。模拟数据仅保留在当前页面，远端同步需接入接口。</small>
      {Object.entries(featureGroups).map(([title, group]) => <div key={title} className="grid gap-2 border-t border-app-divider pt-2">
        <span className="text-sm text-app-secondary">{title}</span>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {Object.entries(group).map(([key, label]) => <Checkbox key={key} checked={!!value.features[key as keyof GovernanceFeatures]}
            onChange={e => change({ ...value, features: { ...value.features, [key]: e.target.checked } })}>{label}</Checkbox>)}
        </div>
      </div>)}
      <small className="text-app-secondary">停用权限种类或期限后，相应授权暂停生效，计时继续。撤销后无法恢复。关闭整个模块将沿用上方基础权限。</small>
    </>}
  </section>;
}
