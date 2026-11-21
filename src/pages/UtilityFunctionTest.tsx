import { useEffect, useRef, useState } from "react";
import { Button, Input } from "antd";
import { clampFinite, delay, downloadBlob, formatBytes } from "../utils";

const sectionClass = "grid min-w-0 content-start gap-3 rounded-lg border border-app-border bg-app-surface p-4";

export default function UtilityFunctionTest() {
  const [value, setValue] = useState("125");
  const [bytes, setBytes] = useState("1536");
  const [delayStatus, setDelayStatus] = useState("尚未开始");
  const [downloadStatus, setDownloadStatus] = useState("");
  const pending = useRef<AbortController | null>(null);
  const waiting = delayStatus === "等待中";

  useEffect(() => () => {
    pending.current?.abort();
    pending.current = null;
  }, []);

  async function startDelay() {
    const controller = new AbortController();
    pending.current = controller;
    setDelayStatus("等待中");
    try {
      await delay(1200, { signal: controller.signal });
      if (pending.current === controller) setDelayStatus("等待完成");
    } catch {
      if (pending.current === controller) setDelayStatus(controller.signal.aborted ? "已取消" : "等待失败");
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function downloadSample() {
    try {
      const blob = new Blob(["downloadBlob 测试文件\n"], { type: "text/plain;charset=utf-8" });
      downloadBlob(blob, "utility-test.txt");
      setDownloadStatus("已发起下载");
    } catch {
      setDownloadStatus("无法发起下载");
    }
  }

  return <main className="mx-auto grid max-w-3xl gap-4 p-4 text-app-text">
    <h1 className="text-xl font-semibold">工具函数测试</h1>
    <div className="grid gap-4 sm:grid-cols-2">
      <section className={sectionClass} aria-labelledby="clamp-heading">
        <h2 id="clamp-heading" className="font-semibold">clampFinite</h2>
        <label className="grid gap-1">限幅输入
          <Input value={value} onChange={event => setValue(event.target.value)} />
        </label>
        <p className="text-sm text-app-secondary">范围 0–100，默认值 50。可试 NaN 或 Infinity。</p>
        <output aria-label="限幅结果">{clampFinite(value.trim() ? Number(value) : undefined, 0, 100, 50)}</output>
      </section>
      <section className={sectionClass} aria-labelledby="delay-heading">
        <h2 id="delay-heading" className="font-semibold">delay</h2>
        <div className="flex flex-wrap gap-2">
          <Button disabled={waiting} onClick={startDelay}>等待 1200 ms</Button>
          <Button disabled={!waiting} onClick={() => pending.current?.abort()}>取消等待</Button>
        </div>
        <output aria-label="等待状态">{delayStatus}</output>
      </section>
      <section className={sectionClass} aria-labelledby="download-heading">
        <h2 id="download-heading" className="font-semibold">downloadBlob</h2>
        <div><Button onClick={downloadSample}>下载测试文件</Button></div>
        <output aria-label="下载状态">{downloadStatus}</output>
      </section>
      <section className={sectionClass} aria-labelledby="bytes-heading">
        <h2 id="bytes-heading" className="font-semibold">formatBytes</h2>
        <label className="grid gap-1">字节数
          <Input inputMode="numeric" value={bytes} onChange={event => setBytes(event.target.value)} />
        </label>
        <output aria-label="格式化结果">{formatBytes(bytes.trim() ? Number(bytes) : NaN)}</output>
      </section>
    </div>
  </main>;
}
