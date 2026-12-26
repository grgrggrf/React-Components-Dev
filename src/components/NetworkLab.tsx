import { useWorkbenchText } from "./WorkbenchLanguage/text";
import { useEffect, useState, type ReactNode } from "react";
import { RequestContext } from "../shared/network/context";
import { createSimulator, type Scenario } from "../shared/network/simulator";

const profileActions = ["读取资料", "保存资料", "关注操作", "拉黑操作", "发送私信", "举报用户", "核对操作"];
const targets: Record<string, string[]> = {
  "/text-translator": ["翻译文本", "发送译文"],
  "/qr-code": ["读取二维码", "扫码操作", "核对扫码结果"],
  "/user-profile-card": profileActions,
  "/countdown-button": ["读取倒计时", "申请放行", "核对放行结果"],
  "/confirm-dialog": ["提交确认操作", "核对确认结果"],
  "/file-uploader": ["加载数据", "上传文件"],
  "/image-viewer": ["加载数据"],
  "/file-preview": ["加载数据"],
  "/dynamic-form": ["加载数据", "保存数据", "核对结果"],
  "/query-builder": ["加载数据"],
  "/tree-picker": ["加载数据"],
  "/detail-view": ["加载数据"],
  "/statistic-card": ["加载数据"],
  "/data-chart": ["加载数据"],
  "/revenue-analytics": ["加载营收", "导出报表"],
  "/ranking-list": ["加载数据"],
  "/notification-center": ["加载数据", "保存数据", "核对结果"],
  "/favorites": ["加载数据", "保存数据", "核对结果"],
  "/interaction-bar": ["加载数据", "保存数据", "核对结果"],
  "/content-publisher": ["加载数据", "保存数据", "核对结果"],
  "/content-tag-system": ["读取标签", "保存作品标签", "申请新标签", "关注标签", "屏蔽标签", "管理标签", "核对标签操作"],
  "/product-card": ["加载数据"],
  "/sku-selector": ["加载数据"],
  "/shopping-cart": ["加载数据", "保存数据", "核对结果"],
  "/order-card": ["加载数据", "保存数据", "核对结果"],
  "/schedule-calendar": ["加载数据", "保存数据", "核对结果"],
  "/kanban-board": ["加载数据", "保存数据", "核对结果"],
  "/approval-flow": ["加载数据", "保存数据", "核对结果"],
  "/print-preview": ["加载数据"],
  "/chat": ["发送消息", "读取会话", "聊天操作"],
  "/video-player": [
    "加载视频",
    "下载视频",
    "发送弹幕",
    "弹幕操作",
    "读取屏蔽词",
    "保存屏蔽词",
    "转写字幕",
    "翻译字幕",
    "视频互动",
  ],
  "/business-table": ["保存表格", "保存工作表", "导出文件"],
  "/layout": ["提交表单", "读取布局数据", "布局图片"],
  "/search": ["搜索"],
  "/episodes": ["加载选集"],
  "/pagination": ["加载分页列表"],
  "/browsing-history": ["读取历史", "修改历史", "读取记录开关"],
  "/carousel": ["加载轮播图片"],
  "/auth": ["获取验证题", "验证答案", "发送验证码", "提交登录注册", "重置密码"],
  "/avatar": ["上传头像", "保存随机头像", "读取示例头像"],
  "/comments": ["读取评论", "发布或操作评论", "上传评论图片", "读取回复", "查看评论", "读取动态", ...profileActions],
  "/rating": ["读取评分", "发布评分", "核对评分"],
};
const faults: [Scenario["fault"], string][] = [
  ["normal", "正常 / 弱网"],
  ["offline", "请求前断网"],
  ["interrupt", "请求过程中断网"],
  ["network", "无法连接服务器"],
  ["timeout", "请求超时"],
  ["lost", "执行后丢失回执"],
  ["invalid", "返回格式错误"],
  [400, "400 参数错误"],
  [401, "401 登录过期"],
  [403, "403 权限不足"],
  [404, "404 内容不存在"],
  [409, "409 数据冲突"],
  [413, "413 文件过大"],
  [429, "429 请求过多"],
  [500, "500 服务错误"],
  [502, "502 网关错误"],
  [503, "503 服务不可用"],
  [504, "504 网关超时"],
];

export function NetworkLab({ path, children }: { path: string; children: ReactNode }) {
  const t = useWorkbenchText();
  const [lab] = useState(createSimulator);
  const [config, set] = useState<Scenario>({
    target: targets[path]?.[0] ?? "",
    fault: "offline",
    latency: 300,
    timeout: 3000,
    retries: 0,
    times: 1,
    chance: 100,
  });
  const [duration, setDuration] = useState(0);
  const [active, setActive] = useState<{ label: string; end: number }>();
  useEffect(() => {
    if (!active?.end) return;
    const timer = window.setTimeout(
      () => {
        lab.configure();
        setActive(undefined);
      },
      Math.max(0, active.end - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [active, lab]);
  const [key, refresh] = useState(0);
  if (!targets[path]) return children;
  function patch(value: Partial<Scenario>) {
    set({ ...config, ...value });
    lab.configure();
    setActive(undefined);
  }
  const number = (
    label: string,
    field: "latency" | "timeout" | "retries" | "times" | "chance",
    min: number,
    max: number,
  ) => (
    <label className="grid gap-1">
      {t(label)}
      <input
        type="number"
        value={config[field]}
        min={min}
        max={max}
        onChange={(e) => patch({ [field]: Math.max(min, Math.min(max, Math.round(Number(e.target.value)))) })}
      />
    </label>
  );
  return (
    <RequestContext.Provider value={lab.run}>
      <details className="mx-auto mb-4 max-w-[1400px] rounded-xl border border-app-border bg-app-surface p-4 text-sm">
        <summary className="cursor-pointer font-semibold">
          {t("网络与异常模拟")} <span className="text-app-primary">{active?.label || t("已关闭")}</span>
        </summary>
        <div className="my-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5 [&_input]:rounded-md [&_input]:border [&_input]:p-2 [&_select]:rounded-md [&_select]:border [&_select]:bg-app-surface [&_select]:p-2">
          <label className="grid gap-1">
            {t("模拟操作")}
            <select value={config.target} onChange={(e) => patch({ target: e.target.value })}>
              {targets[path].map((target) => (
                <option key={target} value={target}>{t(target)}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            {t("网络状态")}
            <select
              value={config.fault}
              onChange={(e) =>
                patch({ fault: faults.find(([v]) => String(v) === e.target.value)?.[0] ?? "normal" })
              }
            >
              {faults.map(([v, label]) => (
                <option key={v} value={v}>
                  {t(label)}
                </option>
              ))}
            </select>
          </label>
          {number("延迟（毫秒）", "latency", 0, 60000)}
          {number("超时（毫秒）", "timeout", 100, 600000)}
          {number("前几次失败（0 为持续）", "times", 0, 100)}
          {number("异常概率（%）", "chance", 0, 100)}
          {number("读取重试次数", "retries", 0, 3)}
          <label className="grid gap-1">
            {t("自动恢复（秒，0 为手动）")}
            <input
              type="number"
              min={0}
              max={3600}
              value={duration}
              onChange={(e) => {
                setDuration(Math.max(0, Math.min(3600, Math.round(Number(e.target.value)))));
                patch({});
              }}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="rounded-md bg-app-primary px-3 py-2 text-white"
            onClick={() => {
              lab.configure(config);
              setActive({
                label: t(config.target) + " · " + t(faults.find(([v]) => v === config.fault)?.[1] ?? ""),
                end: duration ? Date.now() + duration * 1000 : 0,
              });
            }}
          >
            {t("应用到后续请求")}
          </button>
          <button type="button" onClick={() => patch({})}>
            {t("恢复网络")}
          </button>
          <button type="button" onClick={() => refresh((k) => k + 1)}>
            {t("重新挂载演示（重置参数）")}
          </button>
        </div>
        <p className="mt-2 text-app-secondary">
          {path === "/rating" && "请切换到下方的「发布评分」。"}
          {path === "/layout" && "切换到下方「异常演示」可测试读取布局数据与图片。"}
          仅影响本页指定操作。恢复网络只对新请求生效。改动参数后请重新应用。测试首屏可重新挂载。中途断网按延迟时间触发。中途断网和丢失回执都会先执行操作，请仅使用模拟数据。
        </p>
      </details>
      <div key={key} className="contents">
        {children}
      </div>
    </RequestContext.Provider>
  );
}
