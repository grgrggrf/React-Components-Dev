import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import type { CommonIconName } from "../../shared/icons/commonIconCatalog";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import styles from "./BubbleMessage.module.css";

export type BubbleKind = "info" | "success" | "warning" | "error" | "custom";
export type BubbleTextField = "text" | "description";
export interface BubbleEditorHandle {
  editText: (field?: BubbleTextField) => void;
}
export interface BubbleMessageProps {
  kind: BubbleKind;
  text?: string;
  description?: string;
  iconPosition?: "left" | "right";
  fontSize?: number;
  radius?: number;
  gap?: number;
  borderWidth?: number;
  borderColor?: string;
  shadow?: boolean;
  onTextChange?: (field: BubbleTextField, value: string) => void;
  onEditIcon?: () => void;
  /** 省略时按状态选择图标，传 null 隐藏；支持字符、自定义图片和组件。 */
  icon?: ReactNode;
  iconSize?: number;
  color?: string;
  background?: string;
  iconColor?: string;
  width?: number;
  minHeight?: number;
}

export const bubblePresets = {
  custom: {
    label: "自定义", text: "已同步至云端", color: "#183f36", background: "#eaf9f1",
    iconColor: "#23795d", icon: "upload",
  },
  info: {
    label: "正常",
    text: "链接已复制",
    color: "#154a80",
    background: "#eef6ff",
    iconColor: "#2675ba",
    icon: "circle-info",
  },
  success: {
    label: "成功",
    text: "文档已保存",
    color: "#215d43",
    background: "#edf8f0",
    iconColor: "#268151",
    icon: "check",
  },
  warning: {
    label: "警告",
    text: "有未保存的更改",
    color: "#75480f",
    background: "#fff4dd",
    iconColor: "#a56a0e",
    icon: "triangle-alert",
  },
  error: {
    label: "错误",
    text: "保存失败，请检查网络后重试",
    color: "#872b37",
    background: "#fff0f0",
    iconColor: "#bb4153",
    icon: "circle-x",
  },
} satisfies Record<
  BubbleKind,
  { label: string; text: string; color: string; background: string; iconColor: string; icon: CommonIconName }
>;

export function BubbleMessage({
  kind,
  text,
  description, iconPosition, fontSize, radius, gap, borderWidth, borderColor, shadow,
  onTextChange, onEditIcon, ref,
  icon,
  iconSize,
  color,
  background,
  iconColor,
  width,
  minHeight,
  count = 1,
  onClose,
}: BubbleMessageProps & { count?: number; onClose?: () => void; ref?: Ref<BubbleEditorHandle> }) {
  const preset = bubblePresets[kind];
  const size = clampFinite(iconSize, 12, 48, 18);
  const [editing, setEditing] = useState<BubbleTextField | null>(null);
  const [draft, setDraft] = useState("");
  const canceled = useRef(false);
  function editText(field: BubbleTextField = "text") {
    if (!onTextChange) return;
    canceled.current = false;
    setDraft(field === "text" ? text ?? preset.text : description ?? "");
    setEditing(field);
  }
  useImperativeHandle(ref, () => ({ editText }));
  function displayText(field: BubbleTextField, value: string) {
    if (editing !== field) return value && <span data-field={field} onDoubleClick={onTextChange ? () => editText(field) : undefined}>{value}</span>;
    const Editor = field === "text" ? "input" : "textarea";
    return <Editor className={styles.editor} aria-label={field === "text" ? "编辑消息文字" : "编辑补充说明"}
      autoFocus value={draft} maxLength={field === "text" ? 180 : 360}
      onFocus={event => event.currentTarget.select()} onChange={event => setDraft(event.currentTarget.value)}
      onBlur={() => { if (!canceled.current) onTextChange?.(field, draft); setEditing(null); }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
        if (event.key === "Escape" || (event.key === "Enter" && !(field === "description" && event.shiftKey))) {
          event.preventDefault();
          canceled.current = event.key === "Escape";
          event.currentTarget.blur();
        }
      }} />;
  }
  const custom = kind === "custom";
  return (
    <span
      className={styles.bubble}
      data-custom={custom || undefined}
      style={{
        color: color ?? preset.color,
        background: background ?? preset.background,
        fontSize: clampFinite(fontSize, 12, 26, custom ? 16 : 13),
        gap: clampFinite(gap, 0, 24, custom ? 11 : 9),
        borderRadius: clampFinite(radius, 0, 36, custom ? 14 : 10),
        border: `${clampFinite(borderWidth, 0, 4, custom ? 1 : 0)}px solid ${borderColor ?? "#a3cbb9"}`,
        boxShadow: (shadow ?? custom) ? "0 8px 22px #07121b30" : undefined,
        minHeight: clampFinite(minHeight, 32, 100, 40),
        width: width === undefined ? "fit-content" : clampFinite(width, 140, 520, 280),
      }}
    >
      {icon !== null && icon !== "" && (
        <span
          className={styles.icon}
          data-field="icon"
          onDoubleClick={onEditIcon}
          aria-hidden="true"
          style={{ color: iconColor ?? preset.iconColor, width: custom ? size * 1.65 : size, height: custom ? size * 1.65 : size, fontSize: size, order: iconPosition === "right" ? 1 : 0 }}
        >
          {icon === undefined ? <IconGlyph name={preset.icon} size={size} /> : icon}
        </span>
      )}
      <span className={styles.text}>{displayText("text", text ?? preset.text)}{displayText("description", description ?? "")}</span>
      {count > 1 && <small aria-label={`重复 ${count} 次`}>×{count}</small>}
      {onClose && (
        <button type="button" aria-label="关闭消息" className={styles.close} onClick={onClose}>
          <IconGlyph name="close" size={15} />
        </button>
      )}
    </span>
  );
}
