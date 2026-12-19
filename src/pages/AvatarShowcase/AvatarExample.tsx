import { useState } from "react";
import { Button } from "antd";
import {
  MemberAvatar,
  MemberAvatarGroup,
  avatarPresets,
} from "../../uiComponents/MemberAvatar";
import type {
  AvatarReview,
  AvatarRule,
  MemberAvatarProps,
  MemberAvatarGroupProps,
} from "../../uiComponents/MemberAvatar";

export type AvatarSettings = Pick<
  MemberAvatarProps,
  | "name"
  | "size"
  | "shape"
  | "source"
  | "status"
  | "showStatus"
  | "color"
  | "background"
  | "editable"
  | "hintLayout"
  | "hintText"
  | "hintFontSize"
  | "hintTransparency"
  | "poolLimit"
  | "allowCamera"
  | "allowCrop"
  | "maxUploadMB"
  | "rules"
> & {
  layout: MemberAvatarGroupProps["layout"];
  maxVisible: number;
  emptyGroup: boolean;
  simulateError: boolean;
};
const peers = [
  { userId: "chen", name: "陈言", background: "#dce5f4" },
  { userId: "ada", name: "Ada Liu", background: "#f2ddd4" },
  { userId: "zhou", name: "周南", background: "#d8e8db" },
  { userId: "xu", name: "许青", background: "#e6ddf5" },
  { userId: "shen", name: "沈桐", background: "#f3e6c7" },
] as const;
const ruleLabels: Record<AvatarRule, string> = {
  violence: "血腥暴力",
  adult: "色情内容",
  political: "站点限制的政治内容",
};

function previewFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("读取候选头像失败。"));
    reader.readAsDataURL(file);
  });
}

// 本地演示只在当前页面内保存图片。公开头像与待审核图片分别存放。
export function AvatarExample({
  settings,
  group,
  onApplied,
}: {
  settings: AvatarSettings;
  group: boolean;
  onApplied: () => void;
}) {
  const [src, setSrc] = useState<string>(),
    [review, setReview] = useState<AvatarReview | null>(null);
  const [submittedRules, setSubmittedRules] = useState<readonly AvatarRule[]>(
    [],
  );
  const [tag, setTag] = useState<AvatarRule | "">(""),
    [message, setMessage] = useState("");
  const { layout, maxVisible, simulateError, emptyGroup, ...appearance } = settings;
  const member: MemberAvatarProps = {
    ...appearance,
    userId: "member-linzhi-194",
    src: simulateError ? "data:image/png;base64,AA==" : src,
    review,
    sampleImage: avatarPresets[1].src,
    async onSubmit(file, context) {
      const preview = await previewFile(file);
      setSubmittedRules([...context.rules]);
      setTag("");
      setReview({ status: "pending", preview });
      setMessage("");
    },
    onSelectPreset(preset) {
      setSrc(preset.src);
      setReview(null);
      setMessage("已使用网站头像。");
      onApplied();
    },
  };
  const blocked = !!tag && submittedRules.includes(tag);
  function decide(approve: boolean) {
    if (review?.status !== "pending") return;
    if (approve) {
      if (blocked) return;
      setSrc(review.preview);
      setReview(null);
      setMessage("审核通过，头像已更新。");
      onApplied();
    } else {
      setReview({
        status: "rejected",
        reason:
          blocked && tag ? "命中规则：" + ruleLabels[tag] : "请重新选择图片。",
      });
      setMessage("已保留原头像。");
    }
  }
  return (
    <div
      style={{
        display: "grid",
        gap: 16,
        minWidth: 0,
        color: "var(--app-text,inherit)",
      }}
    >
      <article
        style={{
          border: "1px solid var(--app-border,#cad9d0)",
          borderRadius: 16,
          background: "var(--app-surface,Canvas)",
        }}
      >
        <header style={{ padding: "12px 18px", fontWeight: 600 }}>
          {group ? "项目协作" : "成员名片"}
        </header>
        {group ? (
          <div style={{ padding: "12px 18px 24px", display: "grid", gap: 8 }}>
            <strong>春日插画集</strong>
            <small>参与成员 · {emptyGroup ? 0 : peers.length + 1} 人</small>
            <MemberAvatarGroup
              members={emptyGroup ? [] : [
                member,
                ...peers.map((p) => ({ ...p, source: "initials" as const })),
              ]}
              maxVisible={maxVisible}
              layout={layout}
            />
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              style={{
                height: 78,
                background:
                  "radial-gradient(ellipse at 90% 180%, #acd1b2 0 36%, #699884 37% 53%, #3b7364 54% 70%, #21574d 71%)",
              }}
            />
            <div style={{ padding: "0 18px 18px", marginTop: -18 }}>
              <MemberAvatar {...member} />
              <h3 style={{ margin: "8px 0 2px" }}>{member.name}</h3>
              <small>插画设计师 · 视觉设计组</small>
            </div>
          </>
        )}
      </article>
      {message && <small role="status">{message}</small>}
      {review?.status === "pending" && (
        <fieldset
          style={{
            display: "grid",
            gap: 8,
            padding: 12,
            border: "1px solid var(--app-border,#cad9d0)",
          }}
        >
          <legend>模拟审核结果</legend>
          {review.preview && (
            <img
              src={review.preview}
              width={64}
              height={64}
              alt="提交审核的头像"
              style={{ objectFit: "cover" }}
            />
          )}
          <label>
            模拟识别标签{" "}
            <select
              value={tag}
              onChange={(e) => setTag(e.target.value as typeof tag)}
            >
              <option value="">正常图片</option>
              {(Object.keys(ruleLabels) as AvatarRule[]).map((k) => (
                <option value={k} key={k}>
                  {ruleLabels[k]}
                </option>
              ))}
            </select>
          </label>
          {blocked && <small>命中提交时启用的规则，仅可驳回。</small>}
          <div style={{ display: "flex", gap: 8 }}>
            <Button disabled={blocked} onClick={() => decide(true)}>
              通过
            </Button>
            <Button onClick={() => decide(false)}>驳回</Button>
          </div>
        </fieldset>
      )}
    </div>
  );
}
