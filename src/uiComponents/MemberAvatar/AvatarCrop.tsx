import { useEffect, useRef, useState } from "react";
import { Button } from "antd";
import styles from "./avatar.module.css";

export function AvatarCrop({
  url,
  radius,
  apply,
  cancel,
}: {
  url: string;
  radius: string;
  apply: (file: File) => void;
  cancel: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement>();
  const [zoom, setZoom] = useState(1),
    [x, setX] = useState(50),
    [y, setY] = useState(50);
  const [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    const img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setError("无法读取这张图片。");
    img.src = url;
    return () => {
      active.current = false;
      img.onload = null;
      img.onerror = null;
    };
  }, [url]);
  const side = image
    ? Math.min(image.naturalWidth, image.naturalHeight) / zoom
    : 0;
  useEffect(() => {
    const frame = canvas.current,
      ctx = frame?.getContext("2d");
    if (!image || !frame || !ctx) return;
    ctx.clearRect(0, 0, frame.width, frame.height);
    ctx.drawImage(
      image,
      ((image.naturalWidth - side) * x) / 100,
      ((image.naturalHeight - side) * y) / 100,
      side,
      side,
      0,
      0,
      frame.width,
      frame.height,
    );
  }, [image, side, x, y]);
  function finish() {
    if (!canvas.current || !image) return;
    setSaving(true);
    canvas.current.toBlob((blob) => {
      if (!active.current) return;
      setSaving(false);
      if (blob)
        apply(new File([blob], "avatar-crop.png", { type: "image/png" }));
      else setError("生成裁剪图片失败，请重试。");
    }, "image/png");
  }
  return (
    <fieldset className={styles.crop}>
      <legend>调整头像取景</legend>
      <canvas
        ref={canvas}
        width={256}
        height={256}
        style={{ borderRadius: radius }}
        aria-label="头像裁剪预览"
      />
      <label>
        放大比例 · {zoom}×
        <input
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          disabled={saving}
          onChange={(e) => setZoom(e.target.valueAsNumber)}
        />
      </label>
      <label>
        水平位置
        <input
          type="range"
          min={0}
          max={100}
          value={x}
          disabled={saving || image?.naturalWidth === side}
          onChange={(e) => setX(e.target.valueAsNumber)}
        />
      </label>
      <label>
        垂直位置
        <input
          type="range"
          min={0}
          max={100}
          value={y}
          disabled={saving || image?.naturalHeight === side}
          onChange={(e) => setY(e.target.valueAsNumber)}
        />
      </label>
      {error && <span role="alert">{error}</span>}
      <div className={styles.buttons}>
        <Button onClick={cancel}>取消裁剪</Button>
        <Button disabled={!image} loading={saving} onClick={finish}>
          采用取景
        </Button>
      </div>
    </fieldset>
  );
}
