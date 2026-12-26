import { useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { LoadingOutlined } from "@ant-design/icons";
import { axiosGet } from "../../services/axios";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import { useRequest } from "../../shared/network/context";
import { downloadBlob } from "../../utils/downloadBlob/downloadBlob";
import { networkError } from "../../utils/network/request";
import { ControlMenu, type PlayerMenu } from "./ControlMenu";
import type { VideoVariant } from "./types";
import { isVideoFileType, videoFilename } from "./videoDownloads";
import styles from "./VideoPlayer.module.css";

interface Props {
  files: readonly VideoVariant[];
  playingQuality?: string;
  title?: string;
  withCredentials: boolean;
  iconSize: number;
  active: PlayerMenu;
  setActive: Dispatch<SetStateAction<PlayerMenu>>;
  hint: (text: string) => void;
}

export function VideoDownloadMenu({ files, playingQuality, title, withCredentials, iconSize, active, setActive, hint }: Props) {
  const run = useRequest();
  const pending = useRef<AbortController | null>(null);
  const [transfer, setTransfer] = useState<{ label: string; percent?: number }>();
  const [error, setError] = useState<{ message: string; restricted?: boolean }>();
  // 权限被收回时同步取消尚未交给浏览器的请求。
  useLayoutEffect(() => () => pending.current?.abort(), []);

  async function download(file: VideoVariant) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setError(undefined);
    try {
      // 同源文件及本地预览交给浏览器，可直接写入磁盘，无需先在页面缓存整个视频。
      if (new URL(file.src).origin === location.origin) {
        const link = document.createElement("a");
        link.href = file.src;
        link.download = videoFilename(title, file);
        link.click();
      } else {
        // 跨域链接的 download 属性可能被忽略。只在用户选定档位后读取允许跨域的文件。
        setTransfer({ label: file.label });
        const blob = await run("下载视频", signal => axiosGet<Blob>(file.src, undefined, {
          signal, withCredentials, responseType: "blob", timeout: 0,
          onDownloadProgress({ progress }) {
            if (pending.current !== controller || signal.aborted || progress === undefined) return;
            setTransfer({ label: file.label, percent: Math.min(100, Math.floor(progress * 100)) });
          },
        }), { signal: controller.signal, timeoutMs: 30 * 60 * 1000 });
        if (controller.signal.aborted) return;
        if (!blob.size || !isVideoFileType(blob.type)) {
          setError({ message: "未获取到视频文件，请检查下载地址。" });
          hint("下载失败，请检查片源");
          return;
        }
        downloadBlob(blob, videoFilename(title, file, blob.type));
      }
      setActive(current => current === "download" ? null : current);
      hint(file.label + " 已交给浏览器下载");
    } catch (cause) {
      if (controller.signal.aborted) return;
      const failure = networkError(cause);
      // 单档授权失败不能推断整集都不可下载，保留其他档位和手动重试入口。
      const restricted = failure?.code === 401 || failure?.code === 403;
      const message = failure?.code === "network" ? "请检查网络或片源的跨域下载权限。" :
        failure?.message ?? "无法下载文件，请稍后重试。";
      setError({ message: file.label + " · " + message, restricted });
      hint(file.label + (restricted ? " 下载受限" : " 下载失败"));
    } finally {
      pending.current = null;
      setTransfer(undefined);
    }
  }

  return <ControlMenu name="download" label={error?.restricted ? "下载视频，部分档位受限" : "下载视频"} active={active} setActive={setActive}
    trigger={transfer ? <LoadingOutlined /> : <DownloadIcon size={iconSize} restricted={error?.restricted} />}>
    {transfer ? <>
      <span role="status">正在下载 {transfer.label}{transfer.percent !== undefined && " · " + transfer.percent + "%"}</span>
      <button type="button" onClick={() => {
        pending.current?.abort();
        hint("已取消下载");
      }}>取消下载</button>
    </> : <>
      <small>选择下载清晰度</small>
      {error && <span role="alert" className={styles.downloadError}>{error.message}</span>}
      {files.map((file, index) => <button type="button" key={index} aria-label={"下载 " + file.label}
        onClick={() => void download(file)}>
        <span>{file.label}{file.label === playingQuality && <small> · 正在播放</small>}</span>
        <MediaIcon name="download" size={16} />
      </button>)}
    </>}
  </ControlMenu>;
}

function DownloadIcon({ size, restricted }: { size: number; restricted?: boolean }) {
  return <span className={styles.downloadIcon} aria-hidden="true">
    <MediaIcon name="download" size={size} />
    {restricted && <span className={styles.downloadBadge}><MediaIcon name="lock" size={12} /></span>}
  </span>;
}

// 受限时只展示原因，不挂载文件列表或下载处理函数。
export function RestrictedDownloadMenu({ reason, iconSize = 20, menus }: {
  reason: string;
  iconSize?: number;
  menus?: Pick<Props, "active" | "setActive">;
}) {
  const [active, setActive] = useState<PlayerMenu>(null);
  return <ControlMenu {...(menus ?? { active, setActive })} name="download" label="下载受限"
    trigger={<DownloadIcon size={iconSize} restricted />}>
    <strong>下载受限</strong>
    <span>{reason}</span>
  </ControlMenu>;
}
