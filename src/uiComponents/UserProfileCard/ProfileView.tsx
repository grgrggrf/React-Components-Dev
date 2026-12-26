import { useState, type ReactNode } from "react";
import { IconGlyph as Icon } from "../../shared/icons/IconGlyph";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { projectFields } from "./profile";
import type { ProfileAudience, ProfileIdentity, ProfileSnapshot, UserProfileCardProps } from "./types";
import s from "./profile.module.css";

export function Photo({ person }: { person: ProfileIdentity }) {
  const url = resolveHttpUrl(person.avatar);
  const [failed, setFailed] = useState<string>();
  return <span className={s.photo}>
    {url && url !== failed ? <img alt="" src={url} onError={() => setFailed(url)} /> : Array.from(person.name)[0]}
  </span>;
}

export function Badges({ person }: { person: ProfileIdentity }) {
  return <>
    {person.verified && <Icon name="circle-check" size={18} label={person.verified} color="var(--up-accent)" />}
    {!!person.level && <span className={s.vip}><Icon name="crown" size={14} /> VIP {person.level}</span>}
  </>;
}

export function Presence({ online }: { online?: boolean }) {
  return online === undefined ? null : <span className={s.presence} data-live={online}>{online ? "在线" : "离线"}</span>;
}

export function ProfileView({ person, options, audience = "me", visit, children }: {
  person: ProfileSnapshot;
  options: UserProfileCardProps;
  audience?: ProfileAudience;
  visit?: () => void;
  children?: ReactNode;
}) {
  const compact = options.variant === "compact";
  const cover = !compact && options.showCover !== false && resolveHttpUrl(person.cover);
  const access = person.kind === "self" ? "visible" : person.access;
  const fields = person.kind === "self" ? projectFields(person.details, person.online, audience) : person.fields;
  const stats = person.stats;
  const home = visit && access === "visible" && <button className={s.link} type="button" onClick={visit}>
    个人主页 <Icon name="external-link" size={14} />
  </button>;
  const identity = <div className={s.identity}>
    <div className={s.title}><h3>{person.name}</h3><Badges person={person} /></div>
    <div className={s.meta}>
      <span>@{person.handle}</span><Presence online={fields.online} />
      {person.verified && <span className={s.cert}>{person.verified}</span>}
    </div>
  </div>;
  return <div className={s.card} data-compact={compact}>
    {cover && <div className={s.cover}><img alt="" src={cover} onError={event => { event.currentTarget.hidden = true; }} /></div>}
    <div className={s.details}>
      <div className={s.heading} data-cover={!!cover}>
        <Photo person={person} />{compact ? identity : home}
      </div>
      {!compact && identity}
      {access === "visible" ? <>
        {fields.bio && <p className={s.bio}>{fields.bio}</p>}
        <div className={s.facts}>
          {fields.gender && <span><Icon name="user" size={14} />{fields.gender}</span>}
          {fields.age !== undefined && <span>{fields.age} 岁</span>}
          {fields.birthday && <span><Icon name="calendar" size={14} />生日 {fields.birthday}</span>}
          {fields.city && options.showCity !== false && <span><Icon name="map-pin" size={14} />{fields.city}</span>}
          {fields.school && <span><Icon name="school" size={15} />{fields.school}</span>}
        </div>
        {stats && options.showStats !== false && <dl className={s.stats}>
          {([["关注", stats.following], ["粉丝", stats.fans], ["获赞", stats.likes]] as const).map(([label, number]) =>
            <div key={label}><dt>{label}</dt><dd>{number.toLocaleString("zh-CN")}</dd></div>)}
        </dl>}
      </> : <p className={s.restricted}><Icon name={access === "blocked" ? "blocked" : "lock"} size={16} />
        {access === "blocked" ? "已拉黑，无法关注或私信" : "对方设置了资料访问权限"}
      </p>}
      {children}
      {compact && home && <div className={s.foot}>{home}</div>}
    </div>
  </div>;
}
