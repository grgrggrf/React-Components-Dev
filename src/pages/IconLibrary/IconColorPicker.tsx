import { ColorPicker } from "antd";

export function IconColorPicker({ id, value, onCommit }: {
  id: string;
  value: string;
  onCommit: (hex: string) => void;
}) {
  // 拖动中的颜色由取色面板维护，结束时才更新图标列表和复制示例。
  return <ColorPicker value={value} format="hex" disabledAlpha onChangeComplete={color => {
    const hex = color.toHexString();
    if (hex.toLowerCase() !== value.toLowerCase()) onCommit(hex);
  }}>
    <button id={id} type="button" className="h-8 w-10 cursor-pointer rounded border border-app-border focus-visible:outline-2 focus-visible:outline-app-primary"
      style={{ backgroundColor: value }} />
  </ColorPicker>;
}
