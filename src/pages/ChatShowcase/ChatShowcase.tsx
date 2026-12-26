import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useState } from "react";
import { Button, Checkbox, Drawer, Input, InputNumber, Segmented, Slider, message } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { PeerChat } from "../../uiComponents/PeerChat";
import { SupportChat } from "../../uiComponents/SupportChat";
import { AIChat } from "../../uiComponents/AIChat";
import { copyText } from "../../utils/copyText/copyText";
import { componentCode, initial, scenarios, visibleSettings } from "./config";
import type { Scenario, Settings } from "./config";

const peerModes = [
  { value: "direct", label: "私聊" },
  { value: "group", label: "群聊" },
] as const;
const agents = [
  { value: "human", label: "人工客服" },
  { value: "bot", label: "规则机器人" },
  { value: "ai", label: "AI 客服" },
] as const;
function Choice<T extends string>({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: [T, string][];
  value: T;
  change(v: T): void;
}) {
  return (
    <div className="grid grid-cols-[1fr_minmax(0,55%)] items-center gap-3">
      <span>{label}</span>
      <DropdownSelect<T>
        aria-label={label}
        animation="none"
        options={options.map(([value, label]) => ({ label, value }))}
        value={value}
        onChange={(v) => {
          if (v !== undefined) change(v);
        }}
      />
    </div>
  );
}

/** 拖动期间仅更新控件读数，松手后同步到聊天内容和复制代码。 */
function ChatSize({
  label,
  min,
  max,
  value,
  commit,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  commit: (next: number) => void;
}) {
  const [draft, setDraft] = useState<number>();
  return (
    <div className="grid grid-cols-[1fr_minmax(0,55%)] items-center gap-3">
      <span>
        {label} · {draft ?? value} px
      </span>
      <Slider
        min={min}
        max={max}
        value={draft ?? value}
        onChange={setDraft}
        onChangeComplete={(next) => {
          setDraft(undefined);
          commit(next);
        }}
      />
    </div>
  );
}

export default function ChatShowcase() {
  const [name, select] = usePresetState<Scenario>("name", "PeerChat");
  const [settings, set] = usePresetState<Settings>("settings", initial);
  const [open, show] = useState(false);
  const [api, context] = message.useMessage();
  function change<K extends Scenario>(key: K, patch: Partial<Settings[K]>) {
    set((old) => ({ ...old, [key]: { ...old[key], ...patch } }));
  }
  const v = settings[name],
    peer = settings.PeerChat,
    support = settings.SupportChat,
    ai = settings.AIChat;
  const code = componentCode(settings, name);
  async function copy() {
    if (await copyText(code)) api.success("已复制 " + scenarios[name] + " 组件");
    else api.warning("请选中下方代码手动复制");
  }
  const modes =
    name === "PeerChat" ? (
      <Segmented<"direct" | "group">
        options={[...peerModes]}
        value={peer.mode}
        onChange={(mode) => change("PeerChat", { mode })}
      />
    ) : name === "SupportChat" ? (
      <Segmented<"human" | "bot" | "ai">
        options={[...agents]}
        value={support.mode}
        onChange={(mode) => change("SupportChat", { mode })}
      />
    ) : null;
  function check(label: string, value: boolean | undefined, update: (next: boolean) => void) {
    return (
      <Checkbox checked={!!value} onChange={(e) => update(e.target.checked)}>
        {label}
      </Checkbox>
    );
  }
  const copyButton = (
    <PresetButton code={code} group={name} title={scenarios[name]}
      params={{ name, settings }}>
      <button
        type="button"
        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
        style={{ backgroundColor: "var(--app-button,#245acb)", color: "var(--app-button-text,#fff)" }}
        onClick={copy}
      >
        <CommonIcon name="copy" size={16} />
        <WorkbenchText>复制组件</WorkbenchText>
      </button>
    </PresetButton>
  );
  return (
    <main className="mx-auto grid w-full max-w-6xl min-w-0 grid-cols-1 gap-4 px-3 py-5 sm:px-5">
      {context}
      <header className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="text-2xl font-semibold text-app-heading"><WorkbenchText>聊天框</WorkbenchText></h1>
        <Segmented<Scenario>
          options={(Object.keys(scenarios) as Scenario[]).map((value) => ({
            value,
            label: scenarios[value],
          }))}
          value={name}
          onChange={select}
        />
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {modes}
          <Segmented<NonNullable<typeof v.mockData>>
            aria-label="会话初始数据"
            value={v.mockData ?? "sample"}
            options={[
              { value: "sample", label: "示例会话" },
              { value: "emptyMessages", label: "暂无消息" },
              { value: "emptyRooms", label: "暂无会话" },
            ]}
            onChange={mockData => change(name, { mockData })}
          />
        </div>
        <Button onClick={() => show(true)} icon={<CommonIcon name="settings" size={17} />}>
          参数与复制
        </Button>
      </div>
      {name === "PeerChat" ? (
        <PeerChat {...visibleSettings(settings, "PeerChat")} />
      ) : name === "SupportChat" ? (
        <SupportChat {...visibleSettings(settings, "SupportChat")} />
      ) : (
        <AIChat
          {...visibleSettings(settings, "AIChat")}
          onSettingsChange={(next) => change("AIChat", next)}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-app-secondary">当前为本地模拟，消息和附件不会上传。</p>
        {copyButton}
      </div>
      <Drawer
        open={open}
        title={scenarios[name] + " · 参数与复制"}
        size="min(420px,100vw)"
        onClose={() => show(false)}
      >
        <section className="grid grid-cols-1 gap-4">
          {modes}
          <label className="grid gap-1">
            无消息提示
            <Input value={v.emptyText} placeholder={name === "AIChat" ? "今天想聊点什么？" : "还没有消息"}
              onChange={e => change(name, { emptyText: e.target.value })} />
          </label>
          <label className="grid gap-1">
            无会话提示
            <Input value={v.emptyRoomsText} placeholder="暂无会话"
              onChange={e => change(name, { emptyRoomsText: e.target.value })} />
          </label>
          <label className="grid gap-1">
            我的昵称
            <Input
              value={v.userName}
              maxLength={24}
              onChange={(e) => change(name, { userName: e.target.value })}
            />
          </label>
          {name === "AIChat" && (
            <label className="grid gap-1">
              助手名称
              <Input
                value={ai.assistantName}
                maxLength={24}
                onChange={(e) => change("AIChat", { assistantName: e.target.value })}
              />
            </label>
          )}
          {name === "SupportChat" && (
            <label className="grid gap-1">
              客服名称
              <Input
                value={support.title}
                maxLength={32}
                onChange={(e) => change("SupportChat", { title: e.target.value })}
              />
            </label>
          )}
          {name === "AIChat" && (
            <Choice<"balanced" | "brief" | "detailed">
              label="回复风格"
              options={[
                ["balanced", "标准回复"],
                ["brief", "简短回复"],
                ["detailed", "详细回复"],
              ]}
              value={ai.replyStyle ?? "balanced"}
              change={(replyStyle) => change("AIChat", { replyStyle })}
            />
          )}
          <Choice<"auto" | "light" | "dark">
            label="外观"
            options={[
              ["auto", "跟随主题"],
              ["light", "白天"],
              ["dark", "夜间"],
            ]}
            value={v.theme ?? "auto"}
            change={(theme) => change(name, { theme })}
          />
          <Choice<"Enter" | "Ctrl">
            label="发送快捷键"
            options={[
              ["Enter", "Enter"],
              ["Ctrl", "Ctrl / ⌘ + Enter"],
            ]}
            value={v.sendShortcut ?? "Enter"}
            change={(sendShortcut) => change(name, { sendShortcut })}
          />
          <div className="grid grid-cols-2 gap-3">
            {name === "PeerChat" && (
              <>
                {check("已读回执", peer.readReceipts, (readReceipts) =>
                  change("PeerChat", { readReceipts }),
                )}
                {check("允许撤回", peer.allowRecall, (allowRecall) => change("PeerChat", { allowRecall }))}
              </>
            )}
            {name === "SupportChat" && (
              <>
                {support.mode !== "human" &&
                  check("转人工", support.allowHandoff, (allowHandoff) =>
                    change("SupportChat", { allowHandoff }),
                  )}
                {check("关联订单", support.showOrder, (showOrder) => change("SupportChat", { showOrder }))}
                {check("快捷问题", support.quickQuestions, (quickQuestions) =>
                  change("SupportChat", { quickQuestions }),
                )}
              </>
            )}
            {name === "AIChat" && (
              <>
                {check("双侧气泡", ai.bothBubbles, (bothBubbles) => change("AIChat", { bothBubbles }))}
                {check("消息操作栏", ai.showActions, (showActions) => change("AIChat", { showActions }))}
              </>
            )}
            {check("显示头像", v.showAvatar, (showAvatar) => change(name, { showAvatar }))}
            {check("消息时间", v.showTime, (showTime) => change(name, { showTime }))}
            {check("表情", v.emoji, (emoji) => change(name, { emoji }))}
            {check("附件", v.files, (files) => change(name, { files }))}
          </div>
          {v.files && (
            <label className="flex flex-wrap items-center justify-between gap-2">
              单个附件上限（MB）
              <InputNumber<number>
                aria-label="单个附件上限"
                min={0.1}
                precision={1}
                placeholder="不限"
                value={v.maxFileMB ?? null}
                onChange={(n) => change(name, { maxFileMB: n ?? undefined })}
              />
            </label>
          )}
          <ChatSize
            label="消息字号"
            min={12}
            max={22}
            value={v.fontSize ?? 14}
            commit={(fontSize) => change(name, { fontSize })}
          />
          <ChatSize
            label="气泡圆角"
            min={0}
            max={28}
            value={v.bubbleRadius ?? 15}
            commit={(bubbleRadius) => change(name, { bubbleRadius })}
          />
          <div className="flex items-center justify-between">
            <label htmlFor="chat-color">主题色</label>
            <IconColorPicker
              id="chat-color"
              value={v.accent!}
              onCommit={(accent) => change(name, { accent })}
            />
          </div>
          {name === "AIChat" && (
            <div className="flex items-center justify-between">
              <label htmlFor="chat-own">我的气泡底色</label>
              <IconColorPicker
                id="chat-own"
                value={ai.userBubble!}
                onCommit={(userBubble) => change("AIChat", { userBubble })}
              />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-app-divider pt-4">
            <h2 className="font-semibold"><WorkbenchText>直接用在你的项目里</WorkbenchText></h2>
            {copyButton}
          </div>
          <pre className="overflow-auto rounded-xl bg-app-page p-3 text-xs leading-5 text-app-text select-all">
            {code}
          </pre>
          <Button onClick={() => set((old) => ({ ...old, [name]: initial[name] }))}>
            恢复当前方案默认参数
          </Button>
        </section>
      </Drawer>
    </main>
  );
}
