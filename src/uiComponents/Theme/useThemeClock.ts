import { useEffect, useState } from "react";
import type { ThemeProviderProps, ThemeSettings } from "./Theme.types";
import { scheduledTheme } from "./themeSettings";

interface ClockSample { url: string; epoch: number; receivedAt: number }

export function useThemeClock(settings: ThemeSettings, getServerTime: ThemeProviderProps["getServerTime"]) {
  const { policy, manualMode, schedule } = settings;
  const [tick, setTick] = useState(() => Date.now());
  const [systemDark, setSystemDark] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const [sample, setSample] = useState<ClockSample | null>(null);
  const [syncState, setSyncState] = useState({ url: "", message: "", failed: false });
  const serverEnabled = policy === "server";
  const activeSample = serverEnabled && getServerTime && sample?.url === schedule.serverUrl ? sample : null;
  const epoch = activeSample ? activeSample.epoch + performance.now() - activeSample.receivedAt : tick;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const changed = () => setSystemDark(media.matches);
    changed();
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);

  useEffect(() => {
    if (policy !== "local" && policy !== "server") return;
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      setTick(Date.now());
      const now = activeSample ? activeSample.epoch + performance.now() - activeSample.receivedAt : Date.now();
      timer = setTimeout(refresh, 60000 - (now % 60000) + 20);
    }
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearTimeout(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", onVisible); };
  }, [activeSample, policy]);

  useEffect(() => {
    if (!serverEnabled || !schedule.serverUrl || !getServerTime) return;
    let disposed = false;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    async function sync() {
      if (controller) return;
      clearTimeout(timer);
      controller = new AbortController();
      const started = performance.now();
      setSyncState({ url: schedule.serverUrl, message: "正在校准服务器时间", failed: false });
      try {
        const value = await getServerTime!(schedule.serverUrl, controller.signal);
        const timestamp = Date.parse(value);
        if (typeof value !== "string" || !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value) || !Number.isFinite(timestamp)) throw new Error("接口须返回带时区的 ISO 时间");
        if (disposed) return;
        const receivedAt = performance.now();
        setSample({ url: schedule.serverUrl, epoch: timestamp + (receivedAt - started) / 2, receivedAt });
        setSyncState({ url: schedule.serverUrl, message: "服务器时间已校准", failed: false });
      } catch (error) {
        if (disposed) return;
        setSyncState({ url: schedule.serverUrl, message: error instanceof Error ? error.message : "服务器时间请求失败", failed: true });
      } finally {
        controller = undefined;
        if (!disposed) timer = setTimeout(sync, schedule.syncMinutes * 60000);
      }
    }
    const onVisible = () => { if (document.visibilityState === "visible") void sync(); };
    void sync();
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => { disposed = true; controller?.abort(); clearTimeout(timer); window.removeEventListener("focus", onVisible); document.removeEventListener("visibilitychange", onVisible); };
  }, [serverEnabled, schedule.serverUrl, schedule.syncMinutes, getServerTime]);

  let mode = manualMode;
  if (policy === "system") mode = systemDark ? "dark" : "light";
  if (policy === "local" || policy === "server") mode = scheduledTheme(new Date(epoch), schedule.dayStart, schedule.nightStart, policy === "server" ? schedule.serverTimeZone : undefined);
  let clockStatus = "手动选择";
  if (policy === "system") clockStatus = "跟随系统外观";
  if (policy === "local") clockStatus = "使用设备时间和设备时区";
  if (serverEnabled && !schedule.serverUrl) {
    clockStatus = `前端模拟 · 使用设备时间 · ${schedule.serverTimeZone}`;
  } else if (serverEnabled) {
    const message = !getServerTime ? "尚未提供服务器请求函数" : syncState.url === schedule.serverUrl ? syncState.message : "等待服务器时间校准";
    clockStatus = `${message} · ${activeSample ? "使用已校准时间" : "回退到设备时间"} · ${schedule.serverTimeZone}`;
  }
  return { mode, clockStatus, syncFailed: serverEnabled && syncState.url === schedule.serverUrl && syncState.failed };
}
