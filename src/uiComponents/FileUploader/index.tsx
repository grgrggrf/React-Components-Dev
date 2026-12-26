import { createRecordId } from "../../shared/records/createRecordId";
import { useRef, useState, useEffect } from "react";
import { useRequest } from "../../shared/network/context";
import { failureText } from "../../shared/records/failure";
import type { Operation } from "../../shared/records/Panel";
import { formatBytes } from "../../utils/formatBytes/formatBytes";
import { delay } from "../../utils/delay/delay";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";
interface Job {
  id: string;
  file: File;
  status: string;
  progress: number;
}
export interface FileUploaderItem {
  name: string;
  bytes: number;
}
export interface FileUploaderProps extends RecordsProps<FileUploaderItem> {
  maxMB?: number;
  limit?: number;
  compress?: boolean;
  accept?: string;
  auto?: boolean;
  upload?: (file: File, operation: Operation, progress: (fraction: number) => void) => Promise<void>;
}
export function FileUploader(props: FileUploaderProps) {
  return <FileUploaderView key={useRecordScopeKey(props)} {...props} />;
}

function FileUploaderView(props: FileUploaderProps) {
  const {
    maxMB = 20,
    limit = 8,
    compress = true,
    accept = ".png,.jpg,.jpeg,.webp,.mp4,.pdf,.xlsx,.txt",
    auto = false,
    emptyText = "暂未选择文件，点击或拖动文件到这里上传",
  } = props;
  const [queue, setQueue] = useState<Job[]>([]);
  const [notice, setNotice] = useState("");
  const run = useRequest();
  const active = useRef(new Map<string, AbortController>());
  useEffect(() => {
    const jobs = active.current;
    return () => jobs.forEach((c) => c.abort());
  }, []);
  function patch(id: string, patch: Partial<Job>) {
    setQueue((list) => list.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }
  async function start(job: Job) {
    const { id, file } = job;
    if (active.current.has(id)) return;
    const controller = new AbortController();
    active.current.set(id, controller);
    patch(id, { status: "上传中", progress: 0 });
    try {
      const maxBytes = maxMB * 1024 * 1024;
      const prepared = compress
        ? await (
            await import("../../utils/prepareAttachmentForUpload/prepareAttachmentForUpload")
          ).prepareAttachmentForUpload(file, { maxBytes, signal: controller.signal })
        : { file, metLimit: file.size <= maxBytes };
      if (!prepared.metLimit) throw new Error("文件超过大小限制");
      const progress = (value: number) => {
        if (Number.isFinite(value) && !controller.signal.aborted)
          patch(id, { progress: Math.round(Math.min(1, Math.max(0, value)) * 100) });
      };
      await run(
        "上传文件",
        async (signal) => {
          if (props.upload)
            return props.upload(prepared.file, { signal, requestId: id }, (fraction) => {
              if (!signal.aborted) progress(fraction);
            });
          for (let i = 1; i <= 8; i++) {
            await delay(100, { signal });
            progress(i / 8);
          }
        },
        { signal: controller.signal, timeoutMs: 120000 },
      );
      patch(id, { status: "已完成", progress: 100 });
    } catch (e) {
      patch(id, { status: controller.signal.aborted ? "已取消" : failureText(e) });
    } finally {
      active.current.delete(id);
    }
  }
  function pick(files: FileList, count: number) {
    const jobs: Job[] = [];
    const errors: string[] = [];
    for (const file of files) {
      const name = file.name.toLowerCase();
      const allowed = accept
        .toLowerCase()
        .split(",")
        .some((s) => {
          const rule = s.trim();
          return (
            !rule ||
            (rule.startsWith(".")
              ? name.endsWith(rule)
              : rule.endsWith("/*")
                ? file.type.startsWith(rule.slice(0, -1))
                : file.type === rule)
          );
        });
      if (!allowed || !file.size) {
        errors.push(file.name + " 格式不支持或内容为空");
        continue;
      }
      if (count + jobs.length + queue.length >= limit) {
        errors.push("超出数量限制");
        break;
      }
      if ([...queue, ...jobs].some((j) => j.file.name === file.name && j.file.size === file.size)) {
        errors.push("文件已存在");
        continue;
      }
      jobs.push({ id: createRecordId(), file, progress: 0, status: "等待上传" });
    }
    setNotice(errors.join("，"));
    setQueue((list) => list.concat(jobs));
    if (auto) jobs.forEach(start);
  }
  return (
    <Panel<FileUploaderItem>
      {...props}
      emptyText={emptyText}
      validate={(item) => typeof item.name === "string" && Number.isFinite(item.bytes) && item.bytes >= 0}
      allowEmpty
      hideEmpty={queue.length > 0}
    >
      {({ rows }) => (
        <>
          <label
            className="rc-box rc-stack"
            style={{ borderStyle: "dashed", background: "var(--rc-tint)", cursor: "pointer" }}
            tabIndex={0}
            onPaste={(e) => pick(e.clipboardData.files, rows.length)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pick(e.dataTransfer.files, rows.length);
            }}
          >
            <b>选择文件 · 拖放或粘贴至此</b>
            <small>
              最多 {limit} 个，每个 {maxMB} MB · {props.upload ? "已连接上传服务" : "本地模拟，不会发送文件"}
            </small>
            <input
              type="file"
              multiple={limit > 1}
              accept={accept}
              onChange={(e) => {
                if (e.target.files) pick(e.target.files, rows.length);
                e.target.value = "";
              }}
            />
          </label>
          {notice && <p role="alert">{notice}</p>}
          {rows.map((r, i) => (
            <div key={i} className="rc-row">
              {r.name} · {formatBytes(r.bytes)} <span className="rc-tag">已有文件</span>
            </div>
          ))}
          {queue.map((j) => (
            <div key={j.id} className="rc-box rc-row">
              <b>{j.file.name}</b>
              {formatBytes(j.file.size)}
              <progress max="100" value={j.progress} style={{ maxWidth: "100%" }} />
              {j.progress}% <span role="status">{j.status}</span>
              {j.status === "上传中" ? (
                <button type="button" onClick={() => active.current.get(j.id)?.abort()}>
                  取消
                </button>
              ) : (
                <>
                  {j.status !== "已完成" && (
                    <button type="button" onClick={() => start(j)}>
                      {j.status === "等待上传" ? "上传" : "重试"}
                    </button>
                  )}
                  <button type="button" onClick={() => setQueue((list) => list.filter((item) => item !== j))}>
                    移除
                  </button>
                </>
              )}
            </div>
          ))}
          {queue.some((j) => j.status === "等待上传") && (
            <button
              type="button"
              className="rc-primary"
              onClick={() => queue.filter((j) => j.status === "等待上传").forEach(start)}
            >
              上传全部
            </button>
          )}
        </>
      )}
    </Panel>
  );
}
