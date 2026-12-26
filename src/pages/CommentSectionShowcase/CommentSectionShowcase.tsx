import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useEffect, useMemo, useState } from "react";
import { Button, Checkbox, Input, InputNumber } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import {
  CommentSection,
  createCommentMockSource,
} from "../../uiComponents/CommentSection";
import type { CommentMockOptions } from "../../uiComponents/CommentSection";
import { copyText } from "../../utils/copyText/copyText";
import {
  createProfileMock,
  UserProfileCard,
} from "../../uiComponents/UserProfileCard";
import { defaults, members, profilePeople, copyCode } from "./config";
import type { Settings } from "./config";

function Select({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: string;
  choices: [string, string][];
  onChange: (v: string) => void;
}) {
  return (
    <label className="grid gap-1">
      {label}
      <DropdownSelect
        aria-label={label}
        animation="none"
        value={value}
        options={choices.map(([value, label]) => ({ value, label }))}
        onChange={(v) => {
          if (v !== undefined) onChange(v);
        }}
      />
    </label>
  );
}
export default function CommentSectionShowcase() {
  const [settings, setSettings] = usePresetState<Settings>(
      "settings",
      defaults,
    ),
    [identity, setIdentity] = usePresetState("identity", "2001"),
    [account, setAccount] = usePresetState("account", "member"),
    [reason, setReason] = usePresetState("reason", "重复发送广告"),
    [minutes, setMinutes] = usePresetState("minutes", 1590);
  const [until, setUntil] = usePresetState("until", 0),
    [mock, setMock] = usePresetState<CommentMockOptions>("mock", {
      seed: true,
      review: "automatic",
    }),
    [copied, setCopied] = useState(""),
    [loginUrl, setLoginUrl] = usePresetState("loginUrl", ""),
    [loginVisible, setLoginVisible] = useState(false);
  const sample = useMemo(
    () => createCommentMockSource({ failFirstList: mock.failFirstList }),
    [mock.failFirstList],
  );
  // 空白场景使用独立讨论区，返回示例时保留已发表的评论。
  const source = useMemo(
    () =>
      mock.seed === false
        ? createCommentMockSource({
            seed: false,
            failFirstList: mock.failFirstList,
          })
        : sample,
    [sample, mock.seed, mock.failFirstList],
  );
  useEffect(() => source.configure(mock), [source, mock]);
  const [remoteRole, setRemoteRole] = useState<"作者" | "管理员" | "审核系统">(
      "审核系统",
    ),
    [remoteNotice, setRemoteNotice] = useState("");
  const member = members.find((u) => u.id === identity)!;
  const viewer =
    account === "guest"
      ? null
      : account === "banned"
        ? { ...member, ban: { until, reason } }
        : member;
  function put<K extends keyof Settings>(key: K, v: Settings[K]) {
    setSettings((prev) => ({ ...prev, [key]: v }));
    setCopied("");
  }
  function num(
    label: string,
    value: number,
    change: (v: number) => void,
    min: number,
    max: number,
  ) {
    return (
      <label key={label} className="grid gap-1">
        {label}
        <InputNumber
          aria-label={label}
          min={min}
          max={max}
          precision={0}
          value={value}
          onChange={(v) => {
            if (v !== null) change(Math.min(max, Math.max(min, v)));
          }}
        />
      </label>
    );
  }
  function check(label: string, value: boolean, change: (v: boolean) => void) {
    return (
      <Checkbox
        key={label}
        checked={value}
        onChange={(e) => change(e.target.checked)}
      >
        {label}
      </Checkbox>
    );
  }
  const [showProfiles, setShowProfiles] = usePresetState("showProfiles", true);
  const viewerId = viewer?.id ?? null;
  const profiles = useMemo(
    () => createProfileMock({ viewerId, members: profilePeople }),
    [viewerId],
  );
  const snippet = copyCode(
    settings,
    viewer,
    mock,
    loginUrl,
    member,
    showProfiles,
  );
  return (
    <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 p-4">
      <h1 className="text-2xl font-semibold">
        <WorkbenchText>评论区</WorkbenchText>
      </h1>
      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(280px,2fr)]">
        {loginVisible && !viewer ? (
          <div className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-5">
            <h2>账号登录</h2>
            <Button
              type="primary"
              onClick={() => {
                setLoginVisible(false);
                setAccount("member");
              }}
            >
              模拟登录并返回评论区
            </Button>
            <Button onClick={() => setLoginVisible(false)}>返回评论区</Button>
          </div>
        ) : (
          <CommentSection
            {...settings}
            viewer={viewer}
            renderIdentity={
              showProfiles
                ? (user, identity) => (
                    <UserProfileCard
                      userId={user.id}
                      source={profiles}
                      trigger={identity}
                      triggerLabel={"查看" + user.name + "的个人信息"}
                    />
                  )
                : undefined
            }
            source={source}
            loginUrl={loginUrl.trim() || undefined}
            onLogin={loginUrl.trim() ? undefined : () => setLoginVisible(true)}
          />
        )}
        <aside className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-app-border bg-app-surface p-4">
          <h2 className="font-semibold">
            <WorkbenchText>预览与参数</WorkbenchText>
          </h2>
          {check("点击头像或昵称查看个人信息", showProfiles, (value) => {
            setShowProfiles(value);
            setCopied("");
          })}
          {check("模拟暂无评论", mock.seed === false, (empty) => {
            setMock({ ...mock, seed: !empty });
            setRemoteNotice("");
            setCopied("");
          })}
          {mock.seed === false && (
            <small className="text-app-secondary">
              此处从零条评论开始。关闭模拟后恢复示例记录，模拟期间发出的评论不会合并到示例中。
            </small>
          )}
          <label className="grid gap-1">
            无评论提示
            <Input
              value={settings.emptyText}
              onChange={(e) => put("emptyText", e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            筛选无结果提示
            <Input
              value={settings.noResultsText}
              onChange={(e) => put("noResultsText", e.target.value)}
            />
          </label>
          <Select
            label="布局"
            value={settings.layout}
            choices={[
              ["inline", "详情页内嵌"],
              ["sheet", "手机半屏面板"],
            ]}
            onChange={(v) => put("layout", v as Settings["layout"])}
          />
          <Select
            label="预览身份"
            value={identity}
            choices={members.map((u) => [u.id, u.name])}
            onChange={setIdentity}
          />
          <Select
            label="账号状态"
            value={account}
            choices={[
              ["member", "已登录"],
              ["guest", "未登录"],
              ["banned", "已封禁"],
            ]}
            onChange={(v) => {
              setAccount(v);
              setLoginVisible(false);
              if (v === "banned") setUntil(Date.now() + minutes * 60000);
            }}
          />
          {account === "guest" && (
            <label>
              登录地址
              <Input
                placeholder="留空使用模拟登录页"
                value={loginUrl}
                onChange={(e) => setLoginUrl(e.target.value)}
              />
            </label>
          )}
          {account === "banned" && (
            <>
              <label>
                封禁原因
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              {num(
                "封禁时长（分钟）",
                minutes,
                (v) => {
                  setMinutes(v);
                  setUntil(Date.now() + v * 60000);
                },
                1,
                43200,
              )}
            </>
          )}
          <Select
            label="模拟审核结果"
            value={mock.review ?? "approved"}
            choices={[
              ["approved", "直接通过"],
              ["automatic", "模拟自动审核"],
              ["timeout", "审核延迟后通过"],
              ["pending", "待人工复核"],
              ["rejected", "未通过"],
            ]}
            onChange={(v) =>
              setMock({ ...mock, review: v as CommentMockOptions["review"] })
            }
          />
          <details>
            <summary>加载、发言与外观</summary>
            <div className="grid gap-2 pt-2">
              <label>
                内容标识
                <Input
                  value={settings.contentId}
                  onChange={(e) => put("contentId", e.target.value)}
                />
              </label>
              <label>
                标题
                <Input
                  value={settings.title}
                  onChange={(e) => put("title", e.target.value)}
                />
              </label>
              <Select
                label="加载方式"
                value={settings.loading}
                choices={[
                  ["lazy", "触底自动加载"],
                  ["manual", "点击加载更多"],
                ]}
                onChange={(v) => put("loading", v as Settings["loading"])}
              />
              {(
                [
                  ["pageSize", "每批主评论", 1, 100],
                  ["replyPreview", "楼内预览数", 0, 100],
                  ["replyPageSize", "每批回复", 1, 100],
                  ["editMinutes", "编辑期限（分钟）", 0, 10080],
                  ["slowSeconds", "发言间隔（秒）", 0, 3600],
                  ["maxLength", "文字上限", 1, 5000],
                  ["radius", "圆角", 0, 36],
                ] as const
              ).map(([k, l, min, max]) =>
                num(l, settings[k], (v) => put(k, v), min, max),
              )}
              <div className="flex items-center gap-3">
                <label htmlFor="comment-accent">强调色</label>
                <IconColorPicker
                  id="comment-accent"
                  value={settings.accent}
                  onCommit={(hex) => put("accent", hex)}
                />
              </div>
              {(
                [
                  ["sharedInterval", "主评论与回复共用发言间隔"],
                  ["avatars", "显示头像"],
                  ["likes", "允许点赞"],
                  ["showDislikes", "显示踩的人数"],
                  ["emoji", "表情"],
                  ["spoilers", "剧透折叠"],
                  ["readOnly", "只读模式"],
                ] as const
              ).map(([k, l]) => check(l, settings[k], (v) => put(k, v)))}
            </div>
          </details>
          <details>
            <summary>图片与 GIF</summary>
            <div className="grid gap-2 pt-2">
              {(["media", "replyMedia"] as const).map((k) => (
                <fieldset key={k} className="grid gap-2">
                  <legend>{k === "media" ? "主评论" : "楼内回复"}</legend>
                  {(["images", "gif", "imageOnly"] as const).map((field, i) =>
                    check(
                      ["允许静态图片", "允许动图", "允许纯图片发布"][i],
                      settings[k][field],
                      (v) => put(k, { ...settings[k], [field]: v }),
                    ),
                  )}
                  {num(
                    "最多张数",
                    settings[k].maxCount,
                    (v) => put(k, { ...settings[k], maxCount: v }),
                    1,
                    20,
                  )}
                  {num(
                    "单张上限（MB）",
                    settings[k].maxMB,
                    (v) => put(k, { ...settings[k], maxMB: v }),
                    1,
                    50,
                  )}
                </fieldset>
              ))}
              {(["format", "size", "animation"] as const).map((k, i) => (
                <label key={k}>
                  {["格式错误气泡", "压缩后超限气泡", "动图超限气泡"][i]}
                  <Input
                    value={settings.uploadMessages[k]}
                    onChange={(e) =>
                      put("uploadMessages", {
                        ...settings.uploadMessages,
                        [k]: e.target.value,
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </details>
          <details>
            <summary>网络模拟</summary>
            <div className="grid gap-2 pt-2">
              {(
                [
                  ["failFirstList", "首次加载失败"],
                  ["failFirstUpload", "首次上传失败"],
                  ["loseFirstReceipt", "首次发送回执丢失"],
                ] as const
              ).map(([k, l]) =>
                check(l, !!mock[k], (v) => setMock({ ...mock, [k]: v })),
              )}
            </div>
          </details>
          <details>
            <summary>模拟另一端删评</summary>
            <Select
              label="删除方"
              value={remoteRole}
              choices={[
                ["审核系统", "审核系统"],
                ["作者", "作品作者"],
                ["管理员", "管理员"],
              ]}
              onChange={(v) => setRemoteRole(v as typeof remoteRole)}
            />
            <Button
              onClick={() => {
                const name = source.simulateRemoval(
                  { ...settings, viewer },
                  remoteRole,
                );
                setRemoteNotice(
                  name
                    ? "已移除「" +
                        name +
                        "」的一条主评论，可点旧评论的回复、举报或删除。"
                    : "没有可移除的评论",
                );
              }}
            >
              模拟移除一条评论
            </Button>
            <small role="status">{remoteNotice}</small>
          </details>
          <details>
            <summary>独立入口效果图</summary>
            <figure>
              <img
                loading="lazy"
                alt="桌面内嵌评论预览"
                src={new URL("./inline-preview.png", import.meta.url).href}
              />
              <figcaption>桌面内嵌评论</figcaption>
            </figure>
            <figure>
              <img
                loading="lazy"
                alt="手机半屏评论预览"
                src={new URL("./sheet-preview.png", import.meta.url).href}
              />
              <figcaption>手机半屏面板</figcaption>
            </figure>
          </details>
        </aside>
      </section>
      <section className="min-w-0">
        <PresetButton
          code={copyCode(
            settings,
            viewer,
            { seed: mock.seed, review: mock.review },
            loginUrl,
            member,
            showProfiles,
          )}
          params={{
            settings,
            identity,
            account,
            reason,
            minutes,
            until,
            mock: { seed: mock.seed, review: mock.review },
            loginUrl,
            showProfiles,
          }}
        >
          <Button
            onClick={async () =>
              setCopied(
                (await copyText(snippet)) ? "已复制" : "请选中下方代码复制",
              )
            }
          >
            <WorkbenchText>复制组件</WorkbenchText>
          </Button>
        </PresetButton>{" "}
        <span role="status">{copied}</span>
        <pre className="mt-2 max-h-64 overflow-auto rounded-lg border p-3">
          <code>{snippet}</code>
        </pre>
      </section>
    </main>
  );
}
