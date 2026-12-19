import type { LayoutVariant } from "../../uiComponents/ResponsiveLayout";
import styles from "./LayoutShowcase.module.css";

export const layouts: { value: LayoutVariant; label: string }[] = [
  { value: "stack", label: "上下布局" },
  { value: "left", label: "左侧栏" },
  { value: "right", label: "右侧栏" },
  { value: "full-height-left", label: "通高侧栏" },
];

export function Thumbnail({ variant }: { variant: LayoutVariant }) {
  return <span aria-hidden="true" className={styles.thumbnail} data-variant={variant}>
    <i /><i /><i />{variant !== "stack" && <i />}
  </span>;
}
