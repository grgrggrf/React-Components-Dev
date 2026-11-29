import type { ReactNode } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import type { CommonIconName } from "../../shared/icons/commonIconCatalog";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import styles from "./BubbleMessage.module.css";

export type BubbleKind = "info" | "success" | "warning" | "error";
export interface BubbleMessageProps {
  kind: BubbleKind;
  text?: string;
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
  icon,
  iconSize,
  color,
  background,
  iconColor,
  width,
  minHeight,
  count = 1,
  onClose,
}: BubbleMessageProps & { count?: number; onClose?: () => void }) {
  const preset = bubblePresets[kind];
  const size = clampFinite(iconSize, 12, 48, 18);
  return (
    <span
      className={styles.bubble}
      style={{
        color: color ?? preset.color,
        background: background ?? preset.background,
        minHeight: clampFinite(minHeight, 32, 100, 40),
        width: width === undefined ? "fit-content" : clampFinite(width, 140, 520, 280),
      }}
    >
      {icon !== null && icon !== "" && (
        <span
          className={styles.icon}
          aria-hidden="true"
          style={{ color: iconColor ?? preset.iconColor, width: size, height: size, fontSize: size }}
        >
          {icon === undefined ? <IconGlyph name={preset.icon} size={size} /> : icon}
        </span>
      )}
      <span className={styles.text}>{text ?? preset.text}</span>
      {count > 1 && <small aria-label={`重复 ${count} 次`}>×{count}</small>}
      {onClose && (
        <button type="button" aria-label="关闭消息" className={styles.close} onClick={onClose}>
          <IconGlyph name="close" size={15} />
        </button>
      )}
    </span>
  );
}
