import { useId } from "react";
import { Button, Popover } from "antd";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { IconPicker } from "../../components/IconPicker/IconPicker";
import { getLibraryIcon } from "../../components/IconPicker/libraryArtwork";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import {
  actionNames,
  buttonIcons,
  challengeNames,
  randomMethods,
  visibilityNames,
} from "../../uiComponents/AuthForm/config";
import type { AuthAction, AuthConfig, AuthPolicy, AuthText } from "../../uiComponents/AuthForm/config";

const keys = <T extends object>(obj: T) => Object.keys(obj) as (keyof T)[];
const control = "w-full min-w-0 rounded-md border border-app-border bg-app-surface px-2 py-1.5 text-app-text";
export function Choice<T extends string>({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: Partial<Record<T, string>>;
  value: T;
  set: (v: T) => void;
}) {
  return (
    <label className="grid gap-1">
      {label}
      <select aria-label={label} className={control} value={value} onChange={(e) => set(e.target.value as T)}>
        {Object.entries(options).map(([k, n]) => (
          <option key={k} value={k}>
            {String(n)}
          </option>
        ))}
      </select>
    </label>
  );
}
function TextField({ label, value, set }: { label: string; value: string; set: (v: string) => void }) {
  return (
    <label className="grid gap-1">
      {label}
      <input className={control} maxLength={80} value={value} onChange={(e) => set(e.target.value)} />
    </label>
  );
}
function Range({
  label,
  value,
  min = 0,
  max,
  unit = "px",
  set,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  unit?: string;
  set: (v: number) => void;
}) {
  return (
    <label className="grid gap-1">
      <span className="flex justify-between">
        {label}
        <span aria-hidden>
          {value} {unit}
        </span>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
function Color({
  label,
  value,
  fallback,
  set,
}: {
  label: string;
  value: string;
  fallback: string;
  set: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id}>{label}</label>
      <div className="flex items-center gap-1">
        {value && (
          <button
            type="button"
            aria-label={label + "恢复默认"}
            className="cursor-pointer text-xs text-app-secondary"
            onClick={() => set("")}
          >
            恢复
          </button>
        )}
        <IconColorPicker id={id} value={value || fallback} onCommit={set} />
      </div>
    </div>
  );
}
function Check({
  label,
  checked,
  set,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  set: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  );
}
export const tabs = { policies: "按钮验证", validation: "表单校验", appearance: "外观", content: "文案" };
const note = "text-xs text-app-secondary";
const group = "mt-2 grid gap-3";
const fieldNames: Partial<Record<keyof AuthText, string>> = {
  emailLabel: "邮箱",
  phoneLabel: "手机号",
  passwordLabel: "密码",
  newPasswordLabel: "设置密码",
  confirmLabel: "确认密码",
  smsCodeLabel: "短信验证码",
  emailCodeLabel: "邮箱验证码",
};

interface SettingsProps {
  config: AuthConfig;
  change: (patch: Partial<AuthConfig>) => void;
  tab: keyof typeof tabs;
  action: AuthAction;
  setAction: (action: AuthAction) => void;
  demo: boolean;
  setDemo: (value: boolean) => void;
  picker: boolean;
  setPicker: (value: boolean) => void;
  locate: () => void;
  validate: () => void;
}
export function AuthSettings({
  config: c,
  change,
  tab,
  action,
  setAction,
  demo,
  setDemo,
  picker,
  setPicker,
  locate,
  validate,
}: SettingsProps) {
  const p = c.policies[action],
    b = c.buttons[action],
    a = c.appearance,
    v = c.validation,
    brand = c.brand;
  function policy(patch: Partial<AuthPolicy>) {
    change({ policies: { ...c.policies, [action]: { ...p, ...patch } } });
  }
  function button(patch: Partial<typeof b>) {
    change({ buttons: { ...c.buttons, [action]: { ...b, ...patch } } });
  }
  function appearance(patch: Partial<typeof a>) {
    change({ appearance: { ...a, ...patch } });
  }
  function validation(patch: Partial<typeof v>) {
    change({ validation: { ...v, ...patch } });
  }
  function updateBrand(patch: Partial<typeof brand>) {
    change({ brand: { ...brand, ...patch } });
  }
  const textField = (key: keyof AuthText, label: string) => (
    <TextField
      key={key}
      label={label}
      value={c.text[key]}
      set={(s) => change({ text: { ...c.text, [key]: s } })}
    />
  );
  const actionChoice = <Choice label="配置按钮" options={actionNames} value={action} set={setAction} />;
  const locateButton = <Button onClick={locate}>在预览中定位「{actionNames[action]}」</Button>;
  if (tab === "policies")
    return (
      <>
        {actionChoice}
        <Choice
          label="验证策略"
          options={{ off: "关闭", fixed: "固定一种", random: "从候选中随机抽一种" }}
          value={p.mode}
          set={(mode) => policy({ mode })}
        />
        {p.mode === "fixed" && (
          <Choice
            label="固定验证方式"
            options={challengeNames}
            value={p.fixed}
            set={(fixed) => policy({ fixed })}
          />
        )}
        {p.mode === "random" && (
          <fieldset>
            <legend>候选验证方式（{p.pool.length} / 4）</legend>
            <div className="my-2 grid grid-cols-2 gap-2">
              {randomMethods.map((m) => (
                <Check
                  key={m}
                  label={challengeNames[m]}
                  checked={p.pool.includes(m)}
                  disabled={p.pool.length === 1 && p.pool.includes(m)}
                  set={(add) => policy({ pool: add ? [...p.pool, m] : p.pool.filter((i) => i !== m) })}
                />
              ))}
            </div>
            <p className={note}>每次操作只抽取一道题。</p>
          </fieldset>
        )}
        {p.mode !== "off" && (
          <>
            <Choice
              label="验证展示位置"
              options={{ dialog: "居中弹层", inline: "按钮下方展开" }}
              value={p.placement}
              set={(placement) => policy({ placement })}
            />
            <Check label="开启验证遮罩" checked={p.mask} set={(mask) => policy({ mask })} />
            {p.mask && (
              <>
                <Range
                  label="遮罩不透明度"
                  value={p.maskOpacity}
                  max={100}
                  unit="%"
                  set={(maskOpacity) => policy({ maskOpacity })}
                />
                <div aria-hidden className="h-5 rounded bg-app-selected">
                  <div
                    className="h-full rounded"
                    style={{ backgroundColor: "rgba(16,30,27," + p.maskOpacity / 100 + ")" }}
                  />
                </div>
              </>
            )}
          </>
        )}
        <dl className="grid gap-2 rounded-md border border-app-border p-3">
          {keys(actionNames).map((k) => {
            const item = c.policies[k];
            return (
              <div key={k} className="flex justify-between gap-2">
                <dt>{actionNames[k]}</dt>
                <dd className="text-app-secondary">
                  {item.mode === "off"
                    ? "关闭"
                    : item.mode === "random"
                      ? "随机 · " + item.pool.length + " 种"
                      : challengeNames[item.fixed]}
                </dd>
              </div>
            );
          })}
        </dl>
        {locateButton}
      </>
    );
  if (tab === "validation")
    return (
      <>
        <Choice
          label="错误提示样式"
          value={v.look}
          options={{ inline: "字段下方文字", bubble: "字段气泡提示", banner: "表单顶部汇总" }}
          set={(look) => validation({ look })}
        />
        <Choice
          label="字段校验时机"
          value={v.when}
          options={{ submit: "点击操作时", blur: "离开字段及点击操作时" }}
          set={(when) => validation({ when })}
        />
        <Choice
          label="错误提示图标"
          value={v.icon}
          options={{ "circle-alert": "圆形提醒", "triangle-alert": "三角提醒", none: "无图标" }}
          set={(icon) => validation({ icon })}
        />
        <Color
          label="错误文字及边框"
          value={v.color}
          fallback="#a13c34"
          set={(color) => validation({ color })}
        />
        <Color label="提示背景色" value={v.bg} fallback="#fff1ee" set={(bg) => validation({ bg })} />
        <p className={note}>获取验证码只校验收件账号。登录和注册校验当前显示的字段。</p>
        <Button onClick={validate}>预览校验提示</Button>
      </>
    );
  if (tab === "appearance")
    return (
      <>
        {actionChoice}
        <TextField label="按钮文字" value={b.label} set={(label) => button({ label })} />
        <div className="grid grid-cols-2 gap-3">
          <Choice
            label="按钮样式"
            value={b.kind}
            options={{ solid: "实心", outline: "描边", soft: "浅色" }}
            set={(kind) => button({ kind })}
          />
          <Choice label="按钮图标" value={b.icon} options={buttonIcons} set={(icon) => button({ icon })} />
        </div>
        <Choice
          label="图标位置"
          value={b.side}
          options={{ left: "文字左侧", right: "文字右侧" }}
          set={(side) => button({ side })}
        />
        <Color
          label="按钮背景"
          value={b.bg}
          fallback={
            b.kind === "solid"
              ? { landscape: "#216655", mobile: "#9b421a", paper: "#63508d" }[c.preset]
              : "#ffffff"
          }
          set={(bg) => button({ bg })}
        />
        <Color
          label="按钮文字颜色"
          value={b.fg}
          fallback={b.kind === "solid" ? "#ffffff" : "#193731"}
          set={(fg) => button({ fg })}
        />
        <Color
          label="按钮图标色"
          value={b.iconColor}
          fallback={b.fg || (b.kind === "solid" ? "#ffffff" : "#216655")}
          set={(iconColor) => button({ iconColor })}
        />
        <Range label="按钮圆角" value={b.radius} max={30} set={(radius) => button({ radius })} />
        <details>
          <summary>表单文字、边框与输入框</summary>
          <div className={group}>
            <Choice
              label="边框样式"
              value={a.border}
              options={{ solid: "实线", dashed: "虚线", dotted: "点线", none: "无边框" }}
              set={(border) => appearance({ border })}
            />
            <Range label="边框宽度" value={a.width} max={4} set={(width) => appearance({ width })} />
            <Range label="输入框圆角" value={a.radius} max={24} set={(radius) => appearance({ radius })} />
            <Color
              label="边框颜色"
              value={a.borderColor}
              fallback="#c5d3cd"
              set={(borderColor) => appearance({ borderColor })}
            />
            <Color
              label="表单文字色"
              value={a.text}
              fallback="#193731"
              set={(text) => appearance({ text })}
            />
            <Color
              label="输入框背景"
              value={a.fieldBg}
              fallback="#ffffff"
              set={(fieldBg) => appearance({ fieldBg })}
            />
          </div>
        </details>
        <details open>
          <summary>显示与隐藏按钮</summary>
          <div className={group}>
            {keys(visibilityNames).map((k) => (
              <Choice
                key={k}
                label={visibilityNames[k]}
                value={c.visibility[k].style}
                options={{ none: "无", icon: "眼睛图标", text: "文字", both: "图标和文字" }}
                set={(style) =>
                  change({ visibility: { ...c.visibility, [k]: { ...c.visibility[k], style } } })
                }
              />
            ))}
            {Object.values(c.visibility).some((x) => x.style === "text" || x.style === "both") && (
              <>
                <TextField
                  label="显示按钮文字"
                  value={a.showLabel}
                  set={(showLabel) => appearance({ showLabel })}
                />
                <TextField
                  label="隐藏按钮文字"
                  value={a.hideLabel}
                  set={(hideLabel) => appearance({ hideLabel })}
                />
              </>
            )}
            <Check
              label="显示「忘记密码？」入口"
              checked={a.forgotPassword}
              set={(forgotPassword) => appearance({ forgotPassword })}
            />
          </div>
        </details>
        <details>
          <summary>字段默认可见性</summary>
          <div className={group}>
            {keys(visibilityNames).map((k) => (
              <Check
                key={k}
                label={"显示" + visibilityNames[k]}
                checked={c.visibility[k].visible}
                set={(visible) =>
                  change({ visibility: { ...c.visibility, [k]: { ...c.visibility[k], visible } } })
                }
              />
            ))}
          </div>
        </details>
        <details>
          <summary>输入框图标</summary>
          <div className={group}>
            <Check
              label="显示字段图标"
              checked={a.fieldIcons}
              set={(fieldIcons) => appearance({ fieldIcons })}
            />
            <Choice
              label="账号图标"
              options={{ auto: "随凭证方式", mail: "信封", user: "用户", smartphone: "手机", none: "无图标" }}
              value={a.accountIcon}
              set={(accountIcon) => appearance({ accountIcon })}
            />
            <Choice
              label="密码图标"
              options={{ lock: "锁", key: "钥匙", none: "无图标" }}
              value={a.passwordIcon}
              set={(passwordIcon) => appearance({ passwordIcon })}
            />
            <Color
              label="字段图标色"
              value={a.fieldIconColor}
              fallback="#566d65"
              set={(fieldIconColor) => appearance({ fieldIconColor })}
            />
          </div>
        </details>
        {locateButton}
      </>
    );
  const item = brand.kind === "library" ? getLibraryIcon(brand.id) : undefined;
  const suffixes =
    c.initialChannel === "password"
      ? c.initialMode === "login"
        ? ["password"]
        : ["newPassword", "confirm"]
      : c.initialChannel === "email"
        ? ["emailCode"]
        : c.initialChannel === "sms"
          ? ["smsCode"]
          : [];
  const fields = [c.initialChannel === "sms" ? "phone" : "email", ...suffixes];
  return (
    <>
      <Choice
        label="展示模式"
        options={{ demo: "演示预览", production: "正式预览" }}
        value={demo ? "demo" : "production"}
        set={(value) => setDemo(value === "demo")}
      />
      {textField("brand", "品牌名称")}
      <Choice
        label="品牌图标"
        options={{ library: "组件图标库", symbol: "自定义字符", none: "无" }}
        value={brand.kind}
        set={(kind) => updateBrand({ kind })}
      />
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          {brand.kind === "symbol" ? (
            <TextField
              label="自定义图标字符"
              value={brand.symbol}
              set={(symbol) => updateBrand({ symbol })}
            />
          ) : (
            <span className={note}>{item?.label || "从组件图标库选择"}</span>
          )}
        </div>
        <Popover
          trigger="click"
          placement="bottomRight"
          open={picker}
          onOpenChange={setPicker}
          destroyOnHidden
          title="选择品牌图标"
          content={
            picker ? (
              <div style={{ width: "min(395px, calc(100vw - 52px))", maxHeight: "56dvh", overflow: "auto" }}>
                <IconPicker
                  searchLabel="搜索品牌图标"
                  choice={item ? { id: item.value } : undefined}
                  onChange={(value) => {
                    updateBrand({ kind: "library", id: value.id, color: value.color ?? brand.color });
                    setPicker(false);
                  }}
                />
              </div>
            ) : null
          }
        >
          <Button aria-label="打开组件图标库" icon={<CommonIcon name="palette" size={18} />} />
        </Popover>
      </div>
      {item?.kind === "illustration" && (
        <Choice
          label="角色图标清晰度"
          value={brand.quality}
          options={{ standard: "标准", hd: "高清（原图）" }}
          set={(quality) => updateBrand({ quality })}
        />
      )}
      {brand.kind !== "none" && (
        <>
          <Range
            label="品牌图标大小"
            min={12}
            max={64}
            value={brand.size}
            set={(size) => updateBrand({ size })}
          />
          <Color
            label="品牌图标颜色"
            value={brand.color}
            fallback="#334155"
            set={(color) => updateBrand({ color })}
          />
        </>
      )}
      {textField(c.initialMode === "login" ? "loginTitle" : "registerTitle", "当前表单标题")}
      {fields.flatMap((stem) => {
        const labelKey = (stem + "Label") as keyof AuthText,
          name = fieldNames[labelKey] ?? "";
        return [
          textField(labelKey, name + " · 字段名"),
          textField((stem + "Hint") as keyof AuthText, name + " · 占位文字"),
        ];
      })}
      {demo && (
        <>
          {textField("demoNote", "演示提示")}
          <p className={note}>双击预览中的文字或输入框可编辑文案。回车保存，Esc 取消。</p>
        </>
      )}
    </>
  );
}
