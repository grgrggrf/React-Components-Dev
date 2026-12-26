import { useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Drawer, Modal, Popover } from "antd";
import { IconGlyph as Icon } from "../../shared/icons/IconGlyph";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { createProfileMock, isProfileMock } from "./mock";
import { ProfileEditor } from "./ProfileEditor";
import { ProfileView } from "./ProfileView";
import { useProfile } from "./useProfile";
import type { ProfileAction, ProfileSource, PublicProfile, UserProfileCardProps } from "./types";
import s from "./profile.module.css";

type Screen = "card" | "editor" | "home" | "message" | "more" | "block" | "report" | "reported";
const titles = { home: "个人主页", message: "私信", more: "更多操作", block: "确认拉黑", report: "举报用户", reported: "举报已提交" };

function styleFor(p: UserProfileCardProps) {
  const accent = p.accent && /^#[0-9a-f]{6}$/i.test(p.accent) ? p.accent : "#1677ff";
  const [r,g,b] = [1,3,5].map(i => parseInt(accent.slice(i,i+2),16));
  return {
    "--up-accent": accent, "--up-contrast": .299*r + .587*g + .114*b > 155 ? "#122236" : "#fff",
    "--up-radius": clampFinite(p.radius,0,32,18) + "px",
    "--up-width": clampFinite(p.width,260,480,p.variant === "compact" ? 304 : 338) + "px",
    "--up-avatar": clampFinite(p.avatarSize,44,100,78) + "px",
  } as CSSProperties;
}

function Trigger({ options, open, onClick, id }: {
  options: UserProfileCardProps; open: boolean; onClick: () => void; id?: string;
}) {
  return <button type="button" className={s.trigger} aria-expanded={open} aria-haspopup="dialog"
    aria-controls={id} aria-label={options.triggerLabel} onClick={onClick}>{options.trigger}</button>;
}

export function UserProfileCard(props: UserProfileCardProps) {
  const source = useMemo(() => !props.source || props.source === "mock"
    ? createProfileMock() : props.source, [props.source]);
  // 换账号或数据源时直接卸载旧的编辑器，不让前一个人的私密字段闪现。
  const [session, setSession] = useState({ source, version: 0 });
  if (source !== session.source) setSession({ source, version: session.version + 1 });
  return <ProfileEntry key={JSON.stringify([session.version, props.userId])} options={props} source={source} />;
}

type Entry = { options: UserProfileCardProps; source: ProfileSource };
function ProfileEntry({ options, source }: Entry) {
  const [open, setOpen] = useState(!!options.defaultOpen);
  const [sheet, setSheet] = useState(() => typeof window !== "undefined" && window.innerWidth < 640);
  const popup = options.trigger != null;
  useEffect(() => {
    if (!popup || !open || (options.presentation && options.presentation !== "auto")) return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setSheet(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [popup, open, options.presentation]);

  if (popup && !open) return <Trigger options={options} open={false} onClick={() => {
    setSheet(window.innerWidth < 640);
    setOpen(true);
  }} />;
  return <Session options={options} source={source} close={popup ? () => setOpen(false) : undefined}
    sheet={options.presentation === "sheet" || (options.presentation !== "popover" && sheet)} />;
}

function Session({ options, source, close, sheet: preferredSheet }: Entry & { close?: () => void; sheet: boolean }) {
  const id = useId();
  const [screen, setScreen] = useState<Screen>(options.variant === "editor" ? "editor" : "card");
  const [editorSheet, setEditorSheet] = useState(preferredSheet);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState("");
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState("");
  function done(action: ProfileAction) {
    if (action.type === "message") {
      setSent(action.text); setMessage("");
      return;
    }
    if (action.type === "report") {
      setReason(""); setDescription(""); setScreen("reported");
      return;
    }
    if (action.type === "block" && action.enabled) {
      setMessage(""); setSent("");
    }
    setScreen("card");
    setFeedback(action.type === "save" ? "个人资料已保存" : "");
  }
  const api = useProfile(options, source, done);
  const { profile, busy, error, pending, submit } = api;
  const locked = busy || !!pending;
  const editing = screen === "editor" && profile?.kind === "self";
  // 编辑中跨过窄屏断点时切换 Drawer 和 Modal 会卸载表单，保留本次打开的容器。
  const sheet = editing ? editorSheet : preferredSheet;
  const mock = isProfileMock(source);
  const canClose = !profile || (!locked && !editing);
  function change(value: Screen) {
    if (locked) return;
    if (value === "editor") setEditorSheet(preferredSheet);
    api.clear();
    setFeedback("");
    setScreen(value);
  }
  function actions(user: PublicProfile) {
    if (!user.signedIn) return options.onLogin
      ? <button type="button" className={s.primary} onClick={options.onLogin}>登录后互动</button>
      : <small>登录后可关注或私信</small>;
    const blocked = user.access === "blocked";
    const relation = user.following ? user.followsMe ? "互相关注" : "已关注" : user.followsMe ? "回关" : "关注";
    return <>
      {blocked ? <button type="button" onClick={() => submit({ type: "block", enabled: false })}>解除拉黑</button> :
        <button type="button" className={user.following ? undefined : s.primary}
          aria-pressed={user.following} onClick={() => submit({ type: "follow", enabled: !user.following })}>
          <Icon name={user.following ? user.followsMe ? "mutual" : "check" : user.followsMe ? "user-plus" : "plus"} size={16} />{relation}
        </button>}
      {!blocked && user.canMessage && options.allowMessage !== false &&
        <button type="button" onClick={() => options.onMessage ? options.onMessage(user) : change("message")}>
          <Icon name="chat" size={16} />私信
        </button>}
      <button type="button" className={s.more} aria-label="更多操作，拉黑或举报" onClick={() => change("more")}>
        <Icon name="ellipsis" size={19} />
      </button>
    </>;
  }

  function body(): ReactNode {
    if (!profile) return <div className={s.empty} role="status">
      <Icon name={busy ? "timer" : error ? "circle-alert" : "user"} size={30} />
      {busy ? "正在加载个人资料…" : error || options.emptyText || "找不到这位用户，账号可能已注销。"}
      {!busy && <button type="button" onClick={api.reload}><Icon name="refresh" size={16} />重新加载</button>}
    </div>;
    if (screen === "editor" && profile.kind === "self") {
      return <ProfileEditor person={profile} options={options} locked={locked}
        cancel={() => change("card")} save={details => submit({ type: "save", details })} />;
    }
    if (screen === "card" || screen === "editor" ||
      (screen === "message" && (profile.kind !== "public" || !profile.canMessage || options.allowMessage === false))) {
      return <ProfileView person={profile} options={options}
        visit={locked ? undefined : () => options.onVisit ? options.onVisit(profile) : change("home")}>
        <fieldset disabled={locked} className={s.buttons}>
          {profile.kind === "self" ? <button type="button" className={s.primary} onClick={() => change("editor")}>
            <Icon name="edit" size={16} />编辑资料</button> : actions(profile)}
        </fieldset>
      </ProfileView>;
    }
    return <div className={s.dialog}>
      <h3><button type="button" disabled={locked} aria-label="返回名片" onClick={() => change("card")}><Icon name="chevron-left" size={16} /></button>
        {titles[screen]} · {profile.name}</h3>
      {screen === "home" && (profile.posts?.length ? profile.posts.map((post, index) =>
        <div key={index} className={s.post}>
          {resolveHttpUrl(post.image) && <img alt="" src={resolveHttpUrl(post.image)} />}
          <div>{post.title}<small>{post.description}</small></div>
        </div>) : <p>暂无公开作品</p>)}
      {profile.kind === "public" && <>
        {screen === "more" && <div className={s.menu}>
          <button type="button" className={s.red} disabled={locked} onClick={() => profile.access === "blocked"
            ? submit({ type: "block", enabled: false }) : change("block")}>
            <Icon name="blocked" size={17} />{profile.access === "blocked" ? "解除拉黑" : "拉黑用户"}</button>
          <button type="button" disabled={locked || profile.reported} onClick={() => change("report")}>
            <Icon name="report" size={17} />{profile.reported ? "已提交举报" : "举报用户"}</button>
        </div>}
        {screen === "block" && <>
          <p>拉黑后会解除双方的关注关系，并停止收发私信。解除拉黑后需要重新关注。</p>
          <fieldset disabled={locked} className={s.buttons}>
            <button type="button" onClick={() => change("card")}>取消</button>
            <button type="button" className={s.danger} onClick={() => submit({ type: "block", enabled: true })}>确认拉黑</button>
          </fieldset>
        </>}
        {screen === "report" && <form onSubmit={e => {
          e.preventDefault();
          if (reason && !profile.reported && (reason !== "其他" || description.trim())) submit({ type: "report", reason, description: description.trim() });
        }}>
          <fieldset disabled={locked}>
            <label>举报原因<select required value={reason} onChange={e => setReason(e.target.value)}>
              <option value="">请选择原因</option>
              {["骚扰或辱骂","垃圾广告","冒用身份","泄露个人信息","其他"].map(label => <option key={label}>{label}</option>)}
            </select></label>
            <label>补充说明{reason === "其他" && "（必填）"}<textarea value={description} rows={3} required={reason === "其他"}
              maxLength={160} placeholder="请描述具体情况，避免填写真实隐私" onChange={e => setDescription(e.target.value)} /></label>
            <div className={s.buttons}><button type="button" onClick={() => change("card")}>取消</button>
              <button type="submit" className={s.primary} disabled={!reason || (reason === "其他" && !description.trim())}>提交举报</button></div>
          </fieldset>
        </form>}
        {screen === "reported" && <p role="status">{mock ? "本次为模拟举报，未向平台发送任何内容。" : "已收到举报，请等待审核。"}</p>}
        {screen === "message" && <form onSubmit={e => {
          e.preventDefault();
          if (message.trim()) submit({ type: "message", text: message.trim() });
        }}>
          {sent && <div role="status" className={s.sent}>{sent}<small>{mock ? "已模拟发送" : "已发送"}</small></div>}
          <label>消息<textarea rows={3} maxLength={80} value={message} onChange={e => setMessage(e.target.value)}
            placeholder="打个招呼吧…" disabled={locked} /></label>
          <div className={s.buttons}><button className={s.primary} type="submit" disabled={locked || !message.trim()}>
            <Icon name="send" size={16} />发送</button></div>
        </form>}
      </>}
    </div>;
  }
  const ui = <section id={id} className={s.root} role={close ? "dialog" : "region"} aria-label={editing ? "编辑个人信息" : "个人信息卡"}
    style={styleFor(options)} data-editor={editing} data-sheet={!!close && sheet}
    data-popup={!!close && !sheet && !editing} data-theme={options.theme ?? "auto"}
    onKeyDown={e => { if (e.key === "Escape" && close && canClose) close(); }}>
    {close && !editing && <button type="button" className={s.close} aria-label="关闭个人信息" autoFocus={!sheet} disabled={!canClose} onClick={close}>
      <Icon name="close" size={15} /></button>}
    {body()}
    {profile && (busy || error || feedback) && <div className={s.feedback} role="status" data-error={!!error}>
      {busy ? "请求中…" : error || feedback}
      {!busy && pending && <div className={s.buttons}>
        {pending.verify ? <button type="button" onClick={() => {
          if (window.confirm("操作可能已成功。退出会丢弃当前输入，请先在业务系统核对结果，避免重复提交。确定退出吗？")) {
            if (close) close();
            else {
              setScreen("card");
              setFeedback(""); setSent(""); setMessage(""); setReason(""); setDescription("");
              api.discardAndReload();
            }
          }
        }}>退出核对</button> : <button onClick={api.clear} type="button">取消重试</button>}
        <button type="button" className={s.primary} onClick={api.resume}>{pending.verify ? "核对结果" : "重试提交"}</button>
      </div>}
    </div>}
  </section>;
  if (!close) return ui;
  const dismiss = () => { if (canClose) close(); };
  if (sheet || editing) return <>
    <Trigger options={options} id={id} open onClick={dismiss} />
    {sheet ? <Drawer open placement="bottom" size="auto" closable={false} onClose={dismiss}
      styles={{
        wrapper: { width: "min(100%, 520px)", marginInline: "auto" },
        // Drawer 高度随内容变化，直接约束可滚动区域，确保长表单的保存按钮可达。
        body: { padding: 0, maxHeight: "94dvh", overflowY: "auto" },
      }}>
      {ui}
    </Drawer> : <Modal open footer={null} closable={false} width={690} onCancel={dismiss}
      styles={{ container: { padding: 0 } }}>{ui}</Modal>}
  </>;
  return <Popover open placement="rightTop" trigger="click" content={ui}
    styles={{ container: { padding: 0, background: "transparent" } }}
    onOpenChange={value => { if (!value) dismiss(); }}>
    <button type="button" className={s.trigger} aria-label={options.triggerLabel} aria-expanded aria-haspopup="dialog" aria-controls={id}>
      {options.trigger}
    </button>
  </Popover>;
}
