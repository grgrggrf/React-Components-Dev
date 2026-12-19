import { useRequest } from "../../shared/network/context";
import { useEffect, useRef, useState } from "react";
import { Button, Modal } from "antd";
import { AvatarCrop } from "./AvatarCrop";
import { CameraCapture } from "./CameraCapture";
import type { AvatarPreset, MemberAvatarProps } from "./types";
import styles from "./avatar.module.css";

type Method = "camera" | "random" | "upload";
const methods: Record<Method, string> = {
  camera: "拍照",
  random: "网站随机",
  upload: "自定义上传",
};
const formats = ["image/jpeg", "image/png", "image/webp"];

export function AvatarEditor({
  member,
  pool,
  currentSrc,
  radius,
  onClose,
}: {
  member: MemberAvatarProps;
  pool: readonly AvatarPreset[];
  currentSrc?: string;
  radius: string;
  onClose: () => void;
}) {
  const run = useRequest();
  const operation = useRef<AbortController | null>(null);
  const [chosen, setChosen] = useState<Method>(
    member.onSubmit ? "upload" : "random",
  );
  const [presetId, setPresetId] = useState(() => {
    if (member.onSubmit) return "";
    const others = pool.filter(preset => preset.src !== currentSrc);
    const options = others.length ? others : pool;
    return options[Math.floor(Math.random() * options.length)]?.id ?? "";
  });
  const [draft, setDraft] = useState<{ file: File; url: string }>();
  const [crop, setCrop] = useState(false),
    [busy, setBusy] = useState(false),
    [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const revision = useRef(0),
    alive = useRef(true),
    sending = useRef(false);
  const ownedUrl = useRef("");
  const max = member.maxUploadMB === undefined ? 5 : member.maxUploadMB;
  const pending = member.review?.status === "pending";
  const allowed = (Object.keys(methods) as Method[]).filter((m) =>
    m === "random"
      ? member.onSelectPreset && pool.length
      : member.onSubmit && (m !== "camera" || member.allowCamera !== false),
  );
  const method = allowed.includes(chosen) ? chosen : allowed[0];
  const random = method === "random";
  const selected =
    pool.find((p) => p.id === presetId) ??
    pool.find((p) => p.src !== currentSrc) ??
    pool[0];
  const oversized = !!draft && exceedsLimit(draft.file);
  function exceedsLimit(file: File) {
    return max !== null && file.size > max * 1024 * 1024;
  }
  function sizeError() {
    return "图片超过单张 " + max + " MB 上限，请重新选择。";
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      operation.current?.abort();
      revision.current++;
      if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
    };
  }, []);
  function clearDraft() {
    revision.current++;
    setReading(false);
    setCrop(false);
    setDraft(undefined);
    setError("");
    if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
    ownedUrl.current = "";
  }
  function draw(previous?: string) {
    const others = pool.filter(
      (p) =>
        p.id !== previous && (previous !== undefined || p.src !== currentSrc),
    );
    const options = others.length ? others : pool;
    if (options.length)
      setPresetId(options[Math.floor(Math.random() * options.length)].id);
  }
  function switchTo(m: Method) {
    clearDraft();
    setChosen(m);
    if (m === "random") draw();
  }
  async function readFile(file: File) {
    const token = ++revision.current;
    setReading(false);
    if (!formats.includes(file.type)) {
      setError("请选择 JPG、PNG 或 WebP 图片。");
      return;
    }
    if (exceedsLimit(file)) {
      setError(sizeError());
      return;
    }
    setReading(true);
    setError("");
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (token !== revision.current) {
        URL.revokeObjectURL(url);
        return;
      }
      if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
      ownedUrl.current = url;
      setDraft({ file, url });
      setCrop(false);
    } catch {
      URL.revokeObjectURL(url);
      if (token === revision.current) setError("无法读取图片，请重新选择。");
    } finally {
      if (token === revision.current) setReading(false);
    }
  }
  async function sample() {
    const token = ++revision.current;
    setReading(true);
    setError("");
    try {
      const blob = await run("读取示例头像", async signal => {
      const response = await fetch(member.sampleImage!, {signal});
      if (!response.ok) throw new Error();
      return response.blob();
      }, {read:true});
      if (token === revision.current)
        await readFile(new File([blob], "示例头像", { type: blob.type }));
    } catch {
      if (token === revision.current)
        setError("无法读取示例，请选择本地图片。");
    } finally {
      if (token === revision.current) setReading(false);
    }
  }
  async function submit() {
    if (sending.current || pending || crop || reading || !method) return;
    if (
      random
        ? !selected || !member.onSelectPreset
        : !draft || oversized || !member.onSubmit
    )
      return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const controller = new AbortController();
      operation.current = controller;
      if (random) await run("保存随机头像", s => member.onSelectPreset!(selected, member.userId, s), {signal:controller.signal});
      else
        await run("上传头像", signal => member.onSubmit!(draft!.file, {
          signal,
          userId: member.userId,
          rules: member.rules ?? ["violence", "adult"],
        }), {signal:controller.signal, timeoutMs:60000});
      if (alive.current) onClose();
    } catch (cause) {
      if (alive.current)
        setError(cause instanceof Error ? cause.message : "提交失败，请重试。");
    } finally {
      sending.current = false;
      if (alive.current) setBusy(false);
    }
  }
  function close() {
    if (!sending.current) onClose();
  }
  const preview =
    pending && member.review?.status === "pending"
      ? member.review.preview
      : random
        ? selected?.src
        : draft?.url;
  return (
    <Modal
      open
      title="修改头像"
      width={440}
      onCancel={close}
      footer={null}
      closable={!busy}
      keyboard={!busy}
    >
      <div className={styles.editor}>
        {pending ? (
          <p role="status">审核中 · 当前公开头像保留至审核通过。</p>
        ) : (
          <>
            {member.review?.status === "rejected" && (
              <p role="status">审核未通过 · {member.review.reason}</p>
            )}
            <div role="group" aria-label="更换方式" className={styles.buttons}>
              {allowed.map((m) => (
                <Button
                  key={m}
                  type={method === m ? "primary" : "default"}
                  aria-pressed={method === m}
                  disabled={busy}
                  onClick={() => {
                    if (m !== method) switchTo(m);
                  }}
                >
                  {methods[m]}
                </Button>
              ))}
            </div>
            {method === "camera" && !busy && (
              <CameraCapture onFile={readFile} report={setError} />
            )}
            {random && (
              <div className={styles.buttons}>
                <Button
                  disabled={busy || pool.length < 2}
                  onClick={() => draw(selected?.id)}
                >
                  换一张
                </Button>
                <span>网站提供 · {pool.length} 张</span>
              </div>
            )}
            {method === "upload" && (
              <div className={styles.buttons}>
                <label className={styles.file}>
                  选择图片
                  <input
                    disabled={busy}
                    type="file"
                    accept={formats.join(",")}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void readFile(file);
                    }}
                  />
                </label>
                {member.sampleImage && (
                  <Button disabled={busy || reading} onClick={sample}>
                    试用示例图片
                  </Button>
                )}
              </div>
            )}
          </>
        )}
        {preview && (
          <div className={styles.preview}>
            <img
              src={preview}
              alt="候选头像"
              style={{ borderRadius: radius }}
            />
            {pending ? "待审核头像" : "尚未应用"}
          </div>
        )}
        {!pending &&
          !random &&
          draft &&
          member.allowCrop !== false &&
          (crop ? (
            <AvatarCrop
              key={draft.url}
              url={draft.url}
              radius={radius}
              apply={readFile}
              cancel={() => setCrop(false)}
            />
          ) : (
            <Button disabled={busy || reading} onClick={() => setCrop(true)}>
              调整头像取景
            </Button>
          ))}
        {!pending && (
          <small>
            {random
              ? "网站预设头像可直接使用。"
              : "支持 JPG、PNG、WebP。" +
                (max === null ? "单张大小不限。" : "单张最大 " + max + " MB。")}
          </small>
        )}
        {(error || oversized) && (
          <span role="alert">{error || sizeError()}</span>
        )}
        <div className={styles.buttons}>
          <Button disabled={busy} onClick={close}>
            关闭
          </Button>
          {!pending && (
            <Button
              type="primary"
              loading={busy}
              disabled={
                !method ||
                reading ||
                crop ||
                (random ? !selected : !draft || oversized)
              }
              onClick={submit}
            >
              {random ? "使用这张" : "提交审核"}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
