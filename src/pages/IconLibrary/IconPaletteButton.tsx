import { useState, type ReactNode } from "react";
import { Button, Modal } from "antd";
import { ColorPalette } from "../../uiComponents/ColorPalette";

interface Props {
  label: string;
  value: string;
  renderPreview: (hex: string) => ReactNode;
  onCommit: (hex: string) => void;
}

export function IconPaletteButton({ label, value, renderPreview, onCommit }: Props) {
  const [open, setOpen] = useState(false);
  return <>
    <Button size="small" aria-label={label + "色板"} onClick={() => setOpen(true)}>色板</Button>
    <Modal open={open} title={label} footer={null} width={430} centered destroyOnHidden onCancel={() => setOpen(false)}>
      {/* 取消时丢弃草稿。图标的未选中透明度仍由图标库单独管理。 */}
      {open && <ColorPalette view="picker" defaultValue={value} allowAlpha={false}
        renderPreview={color => renderPreview(color.hex)}
        onApply={color => { onCommit(color.hex); setOpen(false); }} />}
    </Modal>
  </>;
}
