import { useEffect, useRef, useState } from "react";
import { Button } from "antd";
import styles from "./avatar.module.css";

export function CameraCapture({
  onFile,
  report,
}: {
  onFile: (file: File) => void;
  report: (message: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const revision = useRef(0);
  const [state, setState] = useState<"off" | "opening" | "ready">("off");
  function release() {
    revision.current++;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }
  useEffect(() => {
    function onHidden() {
      if (document.hidden) {
        release();
        setState("off");
      }
    }
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", release);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", release);
      release();
    };
  }, []);
  async function start() {
    release();
    const ticket = revision.current;
    setState("opening");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      if (ticket !== revision.current || !video.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      video.current.srcObject = media;
      await video.current.play();
      if (ticket === revision.current) {
        setState("ready");
        report("");
      }
    } catch {
      if (ticket !== revision.current) return;
      release();
      setState("off");
      report("无法使用相机，请检查相机权限，或选择系统拍照、自定义上传。");
    }
  }
  function shoot() {
    const image = video.current;
    if (!image?.videoWidth) return;
    const frame = document.createElement("canvas");
    frame.width = image.videoWidth;
    frame.height = image.videoHeight;
    const ctx = frame.getContext("2d");
    if (!ctx) {
      report("无法生成照片，请使用系统拍照。");
      return;
    }
    ctx.drawImage(image, 0, 0);
    release();
    setState("off");
    const ticket = revision.current;
    frame.toBlob(
      (blob) => {
        if (ticket !== revision.current) return;
        if (blob)
          onFile(new File([blob], "avatar-photo.jpg", { type: blob.type }));
        else report("拍照失败，请重新拍摄。");
      },
      "image/jpeg",
      0.9,
    );
  }
  return (
    <>
      <video
        ref={video}
        className={styles.camera}
        hidden={state !== "ready"}
        playsInline
        muted
        autoPlay
        aria-label="相机预览"
      />
      <div className={styles.buttons}>
        {state === "ready" ? (
          <Button onClick={shoot}>拍下照片</Button>
        ) : (
          <Button loading={state === "opening"} onClick={start}>
            开启相机
          </Button>
        )}
        <label className={styles.file}>
          系统拍照
          <input
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) {
                release();
                setState("off");
                onFile(file);
              }
            }}
          />
        </label>
      </div>
    </>
  );
}
