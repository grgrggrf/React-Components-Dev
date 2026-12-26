import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useEffect, useRef, useState } from "react";
import { Button, Input, message } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { copyText } from "../../utils/copyText/copyText";
import { DeliveryNote } from "./DeliveryNote";
import { initial, markProps, copyCode, type Settings } from "./config";
import styles from "./studio.module.css";

function Select<T extends string>({
  label,
  value,
  choices,
  change,
}: {
  label: string;
  value: T;
  choices: [NoInfer<T>, string][];
  change: (v: T) => void;
}) {
  return (
    <div className={styles.field}>
      <span>{label}</span>
      <DropdownSelect<T>
        aria-label={label}
        value={value}
        animation="none"
        options={choices.map(([value, label]) => ({ value, label }))}
        onChange={(v) => {
          if (v !== undefined) change(v);
        }}
      />
    </div>
  );
}
export default function WatermarkShowcase() {
  const [s, setS] = usePresetState<Settings>("s", initial),
    [open, setOpen] = useState(false),
    [notice, setNotice] = useState("当前使用岚川标志");
  const [api, context] = message.useMessage();
  const revision = useRef(0);
  useEffect(
    () => () => {
      revision.current++;
    },
    [],
  );
  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setS((prev) => ({ ...prev, [key]: value }));
  }
  function range(
    key: "opacity" | "angle" | "fontSize" | "imageWidth" | "gapX" | "gapY",
    label: string,
    min: number,
    max: number,
    unit: string,
  ) {
    return (
      <label className={styles.field}>
        <span>
          {label}
          <output>
            {s[key]}
            {unit}
          </output>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          value={s[key]}
          onChange={(e) => update(key, e.target.valueAsNumber)}
        />
      </label>
    );
  }
  function load(file: File) {
    const token = ++revision.current,
      reader = new FileReader();
    const fail = () => {
      if (token === revision.current) setNotice("图片无法读取，请重新选择。");
    };
    reader.onerror = fail;
    reader.onload = async () => {
      try {
        const url = String(reader.result),
          img = new Image();
        img.src = url;
        await img.decode();
        if (token === revision.current) {
          update("image", url);
          setNotice(file.name);
        }
      } catch {
        fail();
      }
    };
    reader.readAsDataURL(file);
  }
  async function copy() {
    if (await copyText(copyCode(s))) api.success("已复制当前水印示例");
    else {
      setOpen(true);
      api.warning("请手动复制下方代码。");
    }
  }
  return (
    <main className={styles.root}>
      {context}
      <header>
        <h1><WorkbenchText>水印</WorkbenchText></h1>
        <label>
          <input
            type="checkbox"
            checked={s.enabled}
            onChange={(e) => update("enabled", e.target.checked)}
          />{" "}
          显示水印
        </label>
      </header>
      <div className={styles.grid}>
        <DeliveryNote mark={markProps(s)} scope={s.scope} />
        <section className={styles.panel} aria-label="水印设置">
          <h2><WorkbenchText>水印设置</WorkbenchText></h2>
          <div className={styles.fields}>
            <Select
              label="水印类型"
              value={s.mode}
              choices={[
                ["text", "文字"],
                ["image", "图片"],
              ]}
              change={(v) => update("mode", v)}
            />
            <Select
              label="覆盖范围"
              value={s.scope}
              choices={[
                ["document", "整份文档"],
                ["details", "仅交付明细"],
              ]}
              change={(v) => update("scope", v)}
            />
            {s.mode === "text" ? (
              <label className={styles.wide}>
                水印文字
                <Input.TextArea
                  rows={2}
                  value={s.content}
                  onChange={(e) => update("content", e.target.value)}
                />
              </label>
            ) : (
              <div className={styles.wide}>
                <label>
                  替换标志图片
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) load(f);
                    }}
                  />
                </label>
                <small role="status">{notice}</small>
              </div>
            )}
            <Select
              label="排列方式"
              value={s.layout}
              choices={[
                ["staggered", "交错平铺"],
                ["grid", "整齐平铺"],
                ["corner", "右下角单枚"],
              ]}
              change={(v) => update("layout", v)}
            />
            {s.mode === "text" && (
              <div className={styles.field}>
                <label htmlFor="wm-ink">文字颜色</label>
                <IconColorPicker
                  id="wm-ink"
                  value={s.color}
                  onCommit={(v) => update("color", v)}
                />
              </div>
            )}
            {range("opacity", "不透明度", 0, 100, "%")}
            {range("angle", "旋转角度", -90, 90, "°")}
            {s.mode === "text"
              ? range("fontSize", "字号", 10, 32, " px")
              : range("imageWidth", "标志宽度", 30, 150, " px")}
            {s.layout !== "corner" && (
              <>
                {range("gapX", "水平间距", 0, 110, " px")}
                {range("gapY", "垂直间距", 0, 100, " px")}
              </>
            )}
          </div>
        </section>
      </div>
      <div className={styles.actions}>
        <PresetButton code={() => copyCode(s)}
          params={{ s }}>
          <Button type="primary" onClick={copy}>
            <WorkbenchText>复制组件</WorkbenchText>
          </Button>
        </PresetButton>
        <Button aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "收起代码" : "查看代码"}
        </Button>
      </div>
      {open && <pre>{copyCode(s)}</pre>}
    </main>
  );
}
