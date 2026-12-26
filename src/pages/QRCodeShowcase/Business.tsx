import { useMemo, useState } from "react";
import { Button, InputNumber } from "antd";
import { createQRDemo, QRSession, type QRAppearance, type QRSessionConfig, type QRSimulation } from "../../uiComponents/QRCode";
import { Choice, fields, Range, Word } from "./Controls";
import type { Content } from "./config";
import { AppEditor } from "./AppDownload";

const common = { normal: "正常", pending: "加载中 · 2.4 秒", empty: "空数据", expired: "已过期",
  offline: "断网", timeout: "加载超时", server: "服务器异常" };
const scenarios = {
  ticket: { ...common, early: "未到入场时间", done: "已核销", refund: "已退款", wrong: "场次不符", unknown: "核销后回执超时" },
  login: { ...common, scanned: "等待确认", done: "登录成功", cancelled: "已取消" },
  payment: { ...common, cancelled: "手机端取消", failed: "支付失败", unknown: "扣款后回执超时", unpaid: "未扣款，回执超时" },
};

export function SessionPreview({ config, appearance, lock, locked }: {
  config: QRSessionConfig; appearance: QRAppearance; lock: (value: boolean) => void; locked: boolean;
}) {
  const [mode, setMode] = useState<QRSimulation>("normal");
  const [revision, setRevision] = useState(0);
  const source = useMemo(() => createQRDemo(config, mode, revision), [config, mode, revision]);
  function restart(next: QRSimulation) {
    setMode(next);
    setRevision(n => n + 1);
  }
  return <div className={fields}>
    <div className="mx-auto flex w-full max-w-md flex-wrap items-end justify-center gap-3" inert={locked}>
      <div className="min-w-0 flex-[1_1_180px]">
        <Choice<QRSimulation> label="业务场景" options={scenarios[config.kind]}
          value={mode} change={restart} />
      </div>
      <Button disabled={locked} onClick={() => restart("normal")}>
        {config.kind === "ticket" ? "换下一张票" : config.kind === "login" ? "重新登录" : "新建模拟订单"}</Button>
    </div>
    <QRSession key={revision} config={config} appearance={appearance} simulate source={source} onLockChange={lock} />
  </div>;
}

export function Business({ content: c, change }: { content: Content; change: (next: Content) => void }) {
  if (c.kind === "app") return <AppEditor app={c} change={change} />;
  if (c.kind === "custom") return <Word label="二维码内容" value={c.value} change={value => change({ ...c, value })} max={4096} />;
  if (c.kind === "profile") return <div className={fields}>
    <Word label="昵称" max={18} value={c.name} change={name => change({ ...c, name })} />
    <Word label="个性签名" max={48} value={c.bio} change={bio => change({ ...c, bio })} />
    <Word label="个人主页" max={2048} value={c.link} change={link => change({ ...c, link })} />
    <Choice label="封面主题" options={{ coast: "海岸", sunset: "日落", pine: "松林" }} value={c.cover} change={cover => change({ ...c, cover })} />
  </div>;
  const title = <Word label={{ login: "站点名称", payment: "商品名称", video: "作品标题", ticket: "活动名称" }[c.kind]}
    value={c.title} change={title => change({ ...c, title })} />;
  if (c.kind === "video") return <div className={fields}>{title}
    <Word label="系列与集数" value={c.series} change={series => change({ ...c, series })} />
    <Word label="作者" value={c.author} change={author => change({ ...c, author })} />
    <Word label="作品链接" max={2048} value={c.link} change={link => change({ ...c, link })} />
    <Range label="视频时长" unit=" 秒" min={1} max={7200} value={c.duration}
      change={duration => change({ ...c, duration, seconds: Math.min(duration, c.seconds) })} />
    <Range label="播放进度" unit=" 秒" min={0} max={c.duration} value={c.seconds} change={seconds => change({ ...c, seconds })} />
    <small>在分享气泡切换是否携带进度，复制和收藏会保留选择。</small>
  </div>;
  if (c.kind === "ticket") return <div className={fields}>{title}
    <Word label="主办方" value={c.organizer} change={organizer => change({ ...c, organizer })} />
    <Word label="入场时间" value={c.date} change={date => change({ ...c, date })} />
    <Word label="活动场馆" value={c.venue} change={venue => change({ ...c, venue })} />
    <Word label="票种" value={c.category} change={category => change({ ...c, category })} />
    <Word label="入场提示" value={c.tip} change={tip => change({ ...c, tip })} />
    <Choice label="核销入口" value={c.gate} options={{ "南门 A 口": "南门 A 口", "东门 B 口": "东门 B 口", "西门 C 口": "西门 C 口" }}
      change={gate => change({ ...c, gate })} />
  </div>;
  return <div className={fields}>{title}
    {c.kind === "payment" && <>
      <label className="grid gap-1">订单金额（元）
        <InputNumber min={.01} max={99999999} precision={2} value={c.amount} style={{ width: "100%" }}
          onChange={amount => { if (amount != null && amount >= .01) change({ ...c, amount }); }} />
      </label>
      <Choice label="支付方式" options={{ 微信支付: "微信支付", 支付宝: "支付宝", 云闪付: "云闪付" }} value={c.method}
        change={method => change({ ...c, method })} />
    </>}
    <Choice label="有效期" value={String(c.seconds)}
      options={c.kind === "payment" ? { "20": "20 秒", "180": "3 分钟", "600": "10 分钟" } : { "15": "15 秒", "60": "1 分钟", "120": "2 分钟", "300": "5 分钟" }}
      change={next => change({ ...c, seconds: Number(next) })} />
  </div>;
}
