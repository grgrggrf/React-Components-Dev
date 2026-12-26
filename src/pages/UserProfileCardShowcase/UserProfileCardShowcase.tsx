import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useMemo, useState } from "react";
import { Button, Input, Segmented, Slider, Switch } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { MemberAvatar } from "../../uiComponents/MemberAvatar";
import { createProfileMock, profileMembers, UserProfileCard, type ProfileSnapshot } from "../../uiComponents/UserProfileCard";
import { copyText } from "../../utils/copyText/copyText";
import { comments, copyCode, defaults, displayProps, scenes, type Scene } from "./config";

function SizeControl({ label, value, min, max, commit }: {
  label: string; value: number; min: number; max: number; commit: (value: number) => void;
}) {
  const [local, setLocal] = useState<number>();
  return <div>
    <div className="flex items-center justify-between">{label}<span className="text-app-secondary">{local ?? value} px</span></div>
    <Slider min={min} max={max} ariaLabelForHandle={label} value={local ?? value}
      onChange={setLocal} onChangeComplete={next => { setLocal(undefined); commit(next); }} />
  </div>;
}

const panel = "min-w-0 rounded-2xl border border-app-border bg-app-surface p-4 sm:p-5";
const deviceSize = { 电脑: "100%", 平板: 680, 手机: 376 };
const themeOptions: { label: string; value: typeof defaults.theme }[] = [
  { label: "跟随", value: "auto" }, { label: "日间", value: "light" }, { label: "夜间", value: "dark" },
];

export default function UserProfileCardShowcase() {
  const [scene, setScene] = usePresetState<Scene>("scene", "owner");
  const [settings, setSettings] = usePresetState("settings", defaults);
  const [device, setDevice] = usePresetState<keyof typeof deviceSize>("device", "电脑");
  const [compactWidth, setCompactWidth] = usePresetState("compactWidth", 304);
  const [guest, setGuest] = usePresetState("guest", false);
  const [empty, setEmpty] = usePresetState("empty", false);
  const [direct, setDirect] = usePresetState("direct", false);
  const [target, setTarget] = usePresetState("target", "lin");
  const [revision, reload] = useState(0);
  const [last, setLast] = useState<{ code: string; ok: boolean }>();
  const owner = scene === "owner", compact = scene === "avatars", mobile = scene === "phone";
  const viewerId = !owner && guest ? null : "me";
  const profiles = useMemo(() => createProfileMock({ viewerId, empty }), [viewerId, empty]);
  const [edited, setEdited] = useState<{ source: typeof profiles; name: string }>();
  const display = displayProps(scene, { ...settings, width: compact ? compactWidth : settings.width }, device === "手机");
  const directId = owner ? "me" : direct && !mobile ? target : undefined;
  const code = copyCode(display, viewerId, empty, directId);
  function patch(changes: Partial<typeof defaults>) {
    setSettings(old => ({ ...old, ...changes }));
  }
  function nameOf(person: typeof profileMembers[number]) {
    return person.id === "me" && edited?.source === profiles ? edited.name : person.name;
  }
  function toggle(label: string, checked: boolean, change: (value: boolean) => void) {
    return <div className="flex items-center justify-between gap-2">
      {label}<Switch aria-label={label} checked={checked} onChange={change} />
    </div>;
  }
  const preview = {
    ...display, source: profiles,
    onCommitted: (user: ProfileSnapshot) => {
      if (user.kind === "self") setEdited({ source: profiles, name: user.name });
    },
  };
  return <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 p-3 sm:p-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-app-heading"><WorkbenchText>个人信息卡</WorkbenchText></h1>
        <p className="mt-1 text-sm text-app-secondary">编辑自己的资料，或从头像和昵称查看他人的名片。</p>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        {last?.code === code && <span className="text-sm text-app-secondary" role="status">{last.ok ? "已复制" : "请在下方手动复制"}</span>}
        <PresetButton code={code} summary={scene}
          params={{ scene, settings, device, compactWidth, guest, empty, direct, target }}>
          <Button type="primary" onClick={async () => setLast({ code, ok: await copyText(code) })}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton>
      </div>
    </header>
    {last?.code === code && !last.ok && <pre className={panel + " overflow-auto text-xs"}>{code}</pre>}
    <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4" role="group" aria-label="使用场景">
      {scenes.map(item => <button type="button" key={item.id} aria-pressed={scene === item.id}
        onClick={() => setScene(item.id)}
        className={"flex cursor-pointer items-center gap-3 rounded-xl border bg-app-surface p-3 text-left sm:px-5 " +
          (scene === item.id ? "border-app-primary text-app-primary shadow-sm" : "border-app-border hover:border-app-primary")}>
        <CommonIcon name={item.icon} size={23} color="currentColor" />
        <span className="grid text-sm font-semibold">{item.label}<span className="text-xs font-normal text-app-secondary">{item.hint}</span></span>
      </button>)}
    </div>
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_302px]">
      <section className={panel}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold"><WorkbenchText>实时预览</WorkbenchText></h2>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<keyof typeof deviceSize> aria-label="预览宽度" options={["电脑", "平板", "手机"]}
              value={mobile ? "手机" : device} disabled={mobile} onChange={setDevice} />
            <Button onClick={() => reload(n => n + 1)}>重新加载</Button>
          </div>
        </div>
        {!owner && !mobile && toggle("常驻展示名片", direct, setDirect)}
        {!owner && directId && <div className="mt-3 flex flex-wrap gap-2">
          {profileMembers.map(person => <Button key={person.id} type={person.id === target ? "primary" : "default"}
            onClick={() => setTarget(person.id)}>{nameOf(person)}</Button>)}
        </div>}
        <div key={scene + revision} className="mx-auto mt-4 grid grid-cols-1 justify-items-center rounded-xl bg-app-page px-2 py-5 sm:px-4"
          style={{ maxWidth: deviceSize[mobile ? "手机" : device] }}>
          {directId ? <UserProfileCard {...preview} userId={directId} /> :
            <div className="w-full max-w-lg rounded-xl border border-app-border bg-app-surface p-4 sm:p-5">
              <h3 className="mb-1 font-semibold">{compact ? "最近互动" : "海边慢行的第三天"}</h3>
              <p className="mb-3 text-sm text-app-secondary">点击头像或昵称{display.presentation === "sheet" ? "打开底部面板" : "查看个人信息"}</p>
              {profileMembers.map((person, i) => {
                const name = nameOf(person);
                return <div key={person.id} className="border-t border-app-border py-4 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <UserProfileCard {...preview} userId={person.id} triggerLabel={"查看" + name + "的个人信息"}
                      trigger={<><MemberAvatar userId={person.id} name={name} src={person.avatar} size={compact ? 46 : 40} /><strong>{name}</strong></>} />
                    <span className="text-xs text-app-secondary">
                      {person.id === viewerId ? "我" : compact ? ["摄影创作者", "插画师", "资料受限", "创作者"][i] : ["作者", "18 分钟前", "52 分钟前", "昨天"][i]}
                    </span>
                  </div>
                  {!compact && <p className="mt-1 pl-12 text-sm">{comments[i]}</p>}
                </div>;
              })}
            </div>}
        </div>
        <p className="mt-4 text-xs leading-6 text-app-secondary">
          {owner ? "点击「预览名片」可切换访客、粉丝、互关和自己四种视角。"
            : "林小满、周木和橘子汽水分别演示未关注、互相关注和资料受限。"}
          仅使用内存示例。切换登录身份或空数据会重置资料，切换场景或重新加载会放弃未保存的输入。
        </p>
      </section>
      <aside className={panel + " grid grid-cols-1 gap-4 text-sm"}>
        <h2 className="text-base font-semibold"><WorkbenchText>参数设置</WorkbenchText></h2>
        <Segmented<typeof settings.theme> block aria-label="名片主题" options={themeOptions}
          value={settings.theme} onChange={theme => patch({ theme })} />
        <div className="flex items-center justify-between">
          <label htmlFor="profile-accent">主题色</label>
          <div className="flex items-center gap-2 text-app-secondary">{settings.accent}
            <IconColorPicker id="profile-accent" value={settings.accent} onCommit={accent => patch({ accent })} />
          </div>
        </div>
        <SizeControl label="名片圆角" min={4} max={30} value={settings.radius} commit={radius => patch({ radius })} />
        {!mobile && <SizeControl key={compact ? "compact" : "card"} label="名片宽度" min={288} max={356}
          value={display.width} commit={width => compact ? setCompactWidth(width) : patch({ width })} />}
        {!compact && <>
          <SizeControl label="头像尺寸" min={58} max={94} value={settings.avatarSize} commit={avatarSize => patch({ avatarSize })} />
          {toggle("显示封面", settings.showCover, showCover => patch({ showCover }))}
        </>}
        {toggle("显示公开城市", settings.showCity, showCity => patch({ showCity }))}
        {toggle("显示关注、粉丝与获赞", settings.showStats, showStats => patch({ showStats }))}
        {!owner && toggle("允许私信", settings.allowMessage, allowMessage => patch({ allowMessage }))}
        <h3 className="border-t border-app-border pt-4 font-semibold">数据与身份</h3>
        {!owner && toggle("模拟未登录", guest, setGuest)}
        {toggle("模拟用户不存在", empty, setEmpty)}
        <label className="grid gap-2">空数据提示
          <Input maxLength={80} value={settings.emptyText} onChange={e => patch({ emptyText: e.target.value })} />
        </label>
        <p className="text-xs leading-5 text-app-secondary">在页面的网络模拟面板选择「读取资料」后重新加载，或选择「保存资料」模拟首次超时、断网和回执丢失。</p>
      </aside>
    </div>
  </main>;
}
