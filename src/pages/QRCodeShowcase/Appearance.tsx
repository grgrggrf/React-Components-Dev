import { Button, Segmented } from "antd";
import { qrStatuses, type QRAppearance, type QRStates, type QRStatus, type QRStatusStyle } from "../../uiComponents/QRCode";
import { Choice, fields, Range, row, SymbolPicker, Tint, Toggle, UploadImage, Word } from "./Controls";

export function Appearance({ value, change, app, advanced }: {
  value: QRAppearance; change: (v: QRAppearance) => void; app: boolean; advanced: boolean;
}) {
  function set(patch: QRAppearance) { change({ ...value, ...patch }); }
  return <div className={fields}>{advanced ? <>
    <Choice label="渲染方式" value={value.type ?? "svg"} options={{ svg: "SVG", canvas: "Canvas" }} change={type => set({ type })} />
    <Choice label="纠错等级" value={value.errorLevel ?? "H"} options={{ L: "L · 低", M: "M · 中", Q: "Q · 较高", H: "H · 高" }}
      change={errorLevel => set({ errorLevel })} />
    {value.errorLevel === "L" && <small>低纠错时自动隐藏中心图标，降低遮挡风险。</small>}
    <Toggle label="自动提升纠错等级" value={value.boostLevel} change={boostLevel => set({ boostLevel })} />
    <Range label="四周留白" unit=" 格" value={value.marginSize ?? 4} min={0} max={16} change={marginSize => set({ marginSize })} />
    <Range label="图标尺寸" min={8} max={Math.floor((value.size ?? 224) * .22)} value={Math.min(value.iconSize ?? 32, Math.floor((value.size ?? 224) * .22))}
      change={iconSize => set({ iconSize })} />
    <Range label="卡片圆角" min={0} max={36} value={value.radius ?? 18} change={radius => set({ radius })} />
    <small>建议保留至少 4 格留白，使用高对比度颜色，并在实际尺寸下试扫。</small>
  </> : <>
    <Range label="二维码尺寸" min={96} max={360} value={value.size ?? 224} change={size => set({ size })} />
    <Tint label="码点颜色" value={value.color ?? "#10294d"} change={color => set({ color })} />
    <Tint label="背景颜色" value={value.bgColor ?? "#ffffff"} change={bgColor => set({ bgColor })} />
    {value.bgColor === value.color && <small role="alert">背景与码点同色，无法识别二维码。</small>}
    <Tint label="按钮颜色" value={value.accent ?? "#1668ed"} change={accent => set({ accent })} />
    {!app && <>
      <Segmented block value={value.icon || ""} options={[{ label: "无图标", value: "" }, { label: "工作台", value: "blocks" }, { label: "山海", value: "travel" }]}
        onChange={icon => set({ icon })} />
      <UploadImage label="上传中心图标" change={icon => set({ icon })} />
    </>}
    <Toggle label="显示边框" value={value.bordered} change={bordered => set({ bordered })} />
    <Choice label="主题" value={value.theme ?? "auto"} options={{ auto: "跟随工作台", light: "白天", dark: "夜间" }} change={theme => set({ theme })} />
  </>}</div>;
}

export const stateNames: Record<QRStatus, string> = { ready: "正常", pending: "加载中", expired: "已过期", scanned: "已扫码",
  done: "已确认", empty: "空数据", offline: "网络断开", timeout: "请求超时", server: "服务器出错" };

export function StateEditor({ status, states, update, select }: {
  status: QRStatus; states: QRStates; update: (next: QRStates) => void; select: (next: QRStatus) => void;
}) {
  const current = { ...qrStatuses[status], ...states[status] };
  function set(patch: Partial<QRStatusStyle>) {
    update({ ...states, [status]: { ...states[status], ...patch } });
  }
  return <div className={fields}>
    <Choice label="编辑状态" options={stateNames} value={status} change={select} />
    <SymbolPicker label="状态图标" value={current.image ? "none" : current.icon} change={icon => set({ icon, image: undefined })} />
    <UploadImage label="上传状态图标" change={image => set({ image })} />
    <Tint label="图标颜色" value={current.color} change={color => set({ color })} />
    <Range label="状态图标尺寸" min={12} max={64} value={current.size} change={size => set({ size })} />
    <Word label="状态标题" value={current.title} change={title => set({ title })} />
    <Word label="辅助说明" value={current.description} change={description => set({ description })} />
    <Toggle label="显示操作按钮" value={current.show} change={show => set({ show })} />
    {current.show && <>
      <Word label="操作按钮" value={current.action} change={action => set({ action })} />
      <SymbolPicker label="按钮图标" value={current.actionImage ? "none" : current.actionIcon} change={actionIcon => set({ actionIcon, actionImage: undefined })} />
      <UploadImage label="上传按钮图标" change={actionImage => set({ actionImage })} />
    </>}
    <div className={row}><Button onClick={() => { const next = { ...states }; delete next[status]; update(next); }}>恢复本状态默认值</Button>
      <small>样式与其他场景共用</small></div>
  </div>;
}
