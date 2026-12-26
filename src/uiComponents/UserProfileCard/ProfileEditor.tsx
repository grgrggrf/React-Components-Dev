import { useId, useState, type ReactNode } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { IconGlyph as Icon } from "../../shared/icons/IconGlyph";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { ageFromBirth, audiences, fieldNames, localDate, scopes, validDetails } from "./profile";
import { Badges, Photo, Presence, ProfileView } from "./ProfileView";
import type { OwnProfile, ProfileAudience, ProfileDetails, ProfileField, UserProfileCardProps } from "./types";
import s from "./profile.module.css";

const names = { all: "访客", fans: "粉丝", mutual: "互关", me: "自己" };
const symbols = { all: "globe", fans: "users", mutual: "mutual", me: "lock" } as const;

function Counter({ control, field, max }: {
  control: Control<ProfileDetails>; field: "name" | "bio"; max: number;
}) {
  const value = useWatch({ control, name: field });
  return <span className={s.counter}>{value.length}/{max}</span>;
}

function Visibility({ control, field, disabled, onChange }: {
  control: Control<ProfileDetails>; field: ProfileField; disabled: boolean; onChange: (value: ProfileAudience) => void;
}) {
  const value = useWatch({ control, name: `privacy.${field}` as const });
  return <label className={s.scope} data-private={value === "me"}>
    <Icon name={symbols[value]} size={14} />
    <select disabled={disabled} aria-label={fieldNames[field] + "的可见范围"} value={value}
      onChange={e => {
        const option = audiences.find(item => item === e.target.value);
        if (option) onChange(option);
      }}>
      {audiences.map(option => <option key={option} value={option}>{scopes[option]}</option>)}
    </select>
    <Icon name="chevron-down" size={13} />
  </label>;
}

export function ProfileEditor({ person, options, locked, cancel, save }: {
  person: OwnProfile; options: UserProfileCardProps; locked: boolean;
  cancel: () => void; save: (details: ProfileDetails) => void;
}) {
  const id = useId();
  const { register, control, setValue, handleSubmit, formState: { isDirty } } = useForm<ProfileDetails>({
    defaultValues: person.details,
  });
  const [preview, setPreview] = useState<ProfileDetails>();
  const [audience, setAudience] = useState<ProfileAudience>("all");
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState("");
  const birth = useWatch({ control, name: "birth" });
  const gender = useWatch({ control, name: "gender" });
  const [birthScope, ageScope] = useWatch({ control, name: ["privacy.birth", "privacy.age"] });
  const revealsYear = birth && birthScope !== "me" && ageScope !== "me";
  const cover = options.showCover !== false && resolveHttpUrl(person.cover);

  function submit(data: ProfileDetails, previewOnly: boolean) {
    const next: ProfileDetails = {
      name: data.name.trim(), bio: data.bio.trim(), city: data.city.trim(), school: data.school.trim(),
      birth: data.birth, age: data.birth ? null : data.age, gender: data.gender,
      privacy: { ...data.privacy, gender: data.gender === "保密" ? "me" : data.privacy.gender },
    };
    if (!validDetails(next)) {
      setError(!next.name ? "昵称不能为空。" : "请检查生日、年龄和资料长度。");
      return;
    }
    setError("");
    if (previewOnly) {
      setAudience("all");
      setPreview(next);
    } else save(next);
  }
  function row(key: ProfileField | "name", body: ReactNode) {
    const label = key === "name" ? "昵称" : fieldNames[key];
    return <div className={s.line}>
      {key === "gender" || key === "online" ? <span>{label}</span> : <label htmlFor={id + key}>{label}</label>}
      <div className={s.field}>{body}</div>
      {key === "name" ? <span className={s.public}><Icon name="globe" size={14} />所有人</span> :
        <Visibility control={control} field={key} disabled={key === "gender" && gender === "保密"}
          onChange={v => setValue(`privacy.${key}`, v, { shouldDirty: true })} />}
    </div>;
  }
  if (preview) {
    const birthdayShown = !!preview.birth && audience !== "me" && audiences.indexOf(preview.privacy.birth) <= audiences.indexOf(audience);
    return <div className={s.editor}>
      <header className={s.bar}><h2>名片预览</h2>
        <button disabled={locked} type="button" onClick={() => setPreview(undefined)}><Icon name="edit" size={15} />返回编辑</button>
      </header>
      <div className={s.preview}>
        <div role="group" aria-label="切换查看身份" className={s.pov}>
          {audiences.map(key => <button key={key} type="button" aria-pressed={key === audience} onClick={() => setAudience(key)}>{names[key]}</button>)}
        </div>
        <div className={s.sample} aria-live="polite">
          <ProfileView person={{ ...person, name: preview.name, details: preview }} audience={audience}
            options={{ ...options, variant: "card" }} />
        </div>
        <small>{audience === "me" ? "本人视角包含仅自己可见的资料。" : "当前仅展示此身份可见的资料。"}
          {birthdayShown && (audiences.indexOf(preview.privacy.age) <= audiences.indexOf(audience)
            ? "同时公开年龄和生日可能让他人推算出生年份。" : "生日仅显示月日。")}</small>
        <button className={s.primary} disabled={locked} type="button" onClick={() => save(preview)}>保存修改</button>
      </div>
    </div>;
  }
  return <form className={s.editor} autoComplete="off" onChange={() => { setDiscard(false); setError(""); }}
    onSubmit={handleSubmit(values => submit(values, false))}>
    <header className={s.bar}><h2>我的信息</h2>
      <button type="button" disabled={locked} onClick={handleSubmit(values => submit(values, true))}>
        <Icon name="eye" size={16} />预览名片
      </button>
    </header>
    <fieldset disabled={locked} className={s.editBody}>
      <div className={s.banner}>
        {cover && <img alt="" src={cover} className={s.landscape} onError={e => { e.currentTarget.hidden = true; }} />}
        <Photo person={person} />
        <div><div className={s.title}><strong>{person.name}</strong><Badges person={person} /></div>
          <div className={s.meta}><span>用户名　@{person.handle}</span><Presence online={person.online} /></div>
        </div>
      </div>
      <div className={s.formHead}><span>基本资料</span><span><Icon name="shield-check" size={15} />谁可以看</span></div>
      {row("name", <><input className={s.counted} id={id+"name"} maxLength={16} required {...register("name")} /><Counter control={control} field="name" max={16} /></>)}
      {row("bio", <><textarea className={s.counted} id={id+"bio"} rows={2} maxLength={80} placeholder="介绍一下自己" {...register("bio")} /><Counter control={control} field="bio" max={80} /></>)}
      {row("gender", <div className={s.genders} role="radiogroup" aria-label="性别">
        {["男", "女", "保密"].map(value => <label key={value}>
          <input type="radio" value={value} {...register("gender", {
            onChange: e => { if (e.target.value === "保密") setValue("privacy.gender", "me", { shouldDirty: true }); },
          })} />{value}</label>)}
      </div>)}
      {row("birth", <div className={s.pair}><input type="date" min="1900-01-01" max={localDate()} id={id+"birth"}
        {...register("birth", { onChange: e => { if (e.target.value) setValue("age", null); } })} />
        <small>对外只显示月日</small></div>)}
      {row("age", <div className={s.pair}>{birth ? <>
        <output id={id+"age"}>{ageFromBirth(birth) ?? "—"} 岁</output><small>根据生日计算</small>
        <button className={s.link} type="button" onClick={() => {
          setValue("age", ageFromBirth(birth), { shouldDirty: true });
          setValue("birth", "", { shouldDirty: true });
          setDiscard(false);
        }}>手动填写</button>
      </> : <><input type="number" min={0} max={130} step={1} id={id+"age"} placeholder="年龄"
        {...register("age", { setValueAs: (v: string | number | null) => v == null || v === "" ? null : Number(v) })} />
        <small>岁 · 填写生日后自动计算</small></>}</div>)}
      {row("school", <input id={id+"school"} maxLength={40} placeholder="请输入学校名称" {...register("school")} />)}
      {row("city", <input id={id+"city"} maxLength={16} placeholder="请输入所在城市" {...register("city")} />)}
      {row("online", <div className={s.pair}><Presence online={person.online} /><small>由系统更新</small></div>)}
    </fieldset>
    <footer className={s.bar}>
      <small role="status">{error || (discard ? "放弃尚未保存的修改？" :
        person.details.birth && !birth ? "保存后将清除原出生日期。" :
        revealsYear ? "同时展示年龄和生日可能让他人推算出生年份。" :
        isDirty ? "修改尚未保存" : "敏感资料默认仅自己可见")}</small>
      <div className={s.buttons}>
        <button type="button" disabled={locked} onClick={() => isDirty && !discard ? setDiscard(true) : cancel()}>{discard ? "确认放弃" : "取消"}</button>
        <button type="submit" disabled={locked} className={s.primary}>保存修改</button>
      </div>
    </footer>
  </form>;
}
