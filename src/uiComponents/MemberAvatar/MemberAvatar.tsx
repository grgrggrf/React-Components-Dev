import { useState, type CSSProperties } from "react";
import { Avatar, Popover } from "antd";
import { UserOutlined } from "@ant-design/icons";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { accountPreset, avatarPresets } from "./presets";
import { AvatarEditor } from "./AvatarEditor";
import type { MemberAvatarProps, MemberAvatarGroupProps } from "./types";
import styles from "./avatar.module.css";

const presence = {
  online: ["在线", "#15966b"],
  busy: ["忙碌", "#c95138"],
  invisible: ["隐身", "#87918f"],
  offline: ["离线", "#87918f"],
};

function initialsFor(name: string) {
  const words = name.trim().split(/\s+/);
  return (
    (Array.from(words[0])[0] ?? "") +
    (words.length > 1 ? Array.from(words.at(-1)!)[0] : "")
  );
}

export function MemberAvatar(props: MemberAvatarProps) {
  return <AvatarForAccount key={props.userId} {...props} />;
}

function AvatarForAccount(p: MemberAvatarProps) {
  const [open, setOpen] = useState(false);
  const size = clampFinite(p.size, 16, 256, 60);
  const font = clampFinite(p.hintFontSize, 10, 32, 12);
  const presets = p.presets ?? avatarPresets;
  const pool = presets.slice(
    0,
    Math.floor(clampFinite(p.poolLimit, 0, presets.length, presets.length)),
  );
  const src = p.src || accountPreset(p.userId, pool)?.src;
  const source = p.source ?? "image",
    status = p.status ?? "online",
    shape = p.shape ?? "circle";
  const initials = (p.initials ?? initialsFor(p.name)).toUpperCase();
  const inside = p.hintLayout === "inside";
  const hint = p.hintText?.trim() || (inside ? "点击修改头像" : "修改头像");
  const perLine = Math.floor((size * 0.77) / font);
  const fits =
    perLine > 0 &&
    Math.ceil(Array.from(hint).length / perLine) * font * 1.2 <= size * 0.69;
  const editable =
    p.editable && Boolean(p.onSubmit || (p.onSelectPreset && pool.length));
  const radius = shape === "circle" ? "50%" : shape === "rounded" ? "22%" : "0";
  const face = (
    <Avatar
      size={size}
      src={source === "image" ? src : undefined}
      alt=""
      draggable={false}
      style={{
        background: p.background ?? "#e8daca",
        color: p.color ?? "#53402e",
        borderRadius: radius,
        filter: status === "offline" ? "grayscale(1)" : undefined,
      }}
      icon={
        source === "icon" || !initials
          ? (p.icon ?? <UserOutlined />)
          : undefined
      }
    >
      {initials}
    </Avatar>
  );
  const dot = p.showStatus && (
    <span
      aria-hidden="true"
      className={styles.dot}
      style={{ background: presence[status][1] }}
    />
  );
  return (
    <span
      className={styles.identity}
      style={
        {
          "--av-radius": radius,
          "--av-size": size + "px",
          "--av-font": font + "px",
          "--av-mask": 1 - clampFinite(p.hintTransparency, 0, 100, 50) / 100,
        } as CSSProperties
      }
    >
      {editable ? (
        <button
          type="button"
          className={styles.trigger}
          data-mask={inside}
          data-inside={inside && fits}
          aria-label={hint + " · " + p.name}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {face}
          {dot}
          <span className={styles.hint} aria-hidden="true">
            {hint}
          </span>
        </button>
      ) : (
        <span className={styles.static} role="img" aria-label={p.name}>
          {face}
          {dot}
        </span>
      )}
      {p.showStatus && <small>{presence[status][0]}</small>}
      {editable && p.review && (
        <small role="status">
          {p.review.status === "pending" ? "审核中" : "审核未通过"}
        </small>
      )}
      {editable && open && (
        <AvatarEditor
          member={p}
          pool={pool}
          currentSrc={src}
          radius={radius}
          onClose={() => setOpen(false)}
        />
      )}
    </span>
  );
}

export function MemberAvatarGroup({
  members,
  emptyText = "暂无协作成员",
  maxVisible = 3,
  layout = "stack",
  size = 42,
}: MemberAvatarGroupProps) {
  if (!members.length) return <span role="status">{emptyText}</span>;
  const count = Math.floor(
    clampFinite(maxVisible, 1, Math.max(1, members.length), 3),
  );
  const overflow = members.slice(count);
  return (
    <Avatar.Group
      className={[styles.group, layout === "stack" ? styles.stacked : ""].join(
        " ",
      )}
      style={{ gap: layout === "row" ? 5 : 0 }}
    >
      {members.slice(0, count).map((member) => (
        <span
          key={member.userId}
          className={layout === "stack" ? styles.overlap : undefined}
        >
          <MemberAvatar
            {...member}
            editable={false}
            size={size}
            showStatus={false}
          />
        </span>
      ))}
      {overflow.length > 0 && (
        <Popover
          trigger="click"
          content={
            <ul className={styles.names}>
              {overflow.map((m) => (
                <li key={m.userId}>{m.name}</li>
              ))}
            </ul>
          }
        >
          <button
            type="button"
            className={styles.surplus}
            style={{ width: size, height: size }}
            aria-label={"查看其余 " + overflow.length + " 位成员"}
          >
            +{overflow.length}
          </button>
        </Popover>
      )}
    </Avatar.Group>
  );
}
