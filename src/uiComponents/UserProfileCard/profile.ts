import { RequestError } from "../../utils/network/request.ts";
import type { OwnProfile, ProfileAudience, ProfileDetails, ProfileField, ProfileFields, ProfileReceipt, ProfileSnapshot } from "./types";

export const fields: ProfileField[] = ["bio", "gender", "birth", "age", "school", "city", "online"];
export const fieldNames: Record<ProfileField, string> = {
  bio: "个性签名", gender: "性别", birth: "出生日期", age: "年龄", school: "学校信息", city: "所在城市", online: "在线状态",
};
export const audiences: ProfileAudience[] = ["all", "fans", "mutual", "me"];
export const scopes: Record<ProfileAudience, string> = {
  all: "所有人", fans: "我的粉丝", mutual: "互相关注", me: "仅自己",
};

export function localDate(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, "0");
  return [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join("-");
}

export function ageFromBirth(birth: string, today = localDate()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || birth < "1900-01-01" || birth > today) return null;
  const date = new Date(birth + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== birth) return null;
  const age = Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(today.slice(5) < birth.slice(5));
  return age >= 0 && age <= 130 ? age : null;
}

function validAge(age: number) {
  return Number.isInteger(age) && age >= 0 && age <= 130;
}

function text(value: string, length: number) {
  return typeof value === "string" && value.length <= length;
}

export function validDetails(d: ProfileDetails) {
  return d && text(d.name, 16) && !!d.name.trim() && text(d.bio, 80) && text(d.school, 40) &&
    text(d.city, 16) && ["男", "女", "保密"].includes(d.gender) && typeof d.birth === "string" &&
    (d.birth ? ageFromBirth(d.birth) !== null && d.age === null : d.age === null || validAge(d.age)) &&
    fields.every(key => audiences.includes(d.privacy?.[key]));
}

/** 仅用于本人预览及内存 Mock。生产访客接口必须在服务器做相同的字段裁剪。 */
export function projectFields(d: ProfileDetails, online: boolean, audience: ProfileAudience): ProfileFields {
  const visible = (key: ProfileField) => {
    const min = audiences.indexOf(d.privacy[key]);
    return min >= 0 && audiences.indexOf(audience) >= min;
  };
  const view: ProfileFields = {};
  if (visible("bio") && d.bio) view.bio = d.bio;
  if (visible("gender") && (d.gender !== "保密" || audience === "me")) view.gender = d.gender;
  if (visible("city") && d.city) view.city = d.city;
  if (visible("school") && d.school) view.school = d.school;
  if (visible("online")) view.online = online;
  if (visible("birth") && d.birth) view.birthday = audience === "me" ? d.birth : d.birth.slice(5);
  const age = d.birth ? ageFromBirth(d.birth) : d.age;
  if (visible("age") && age !== null) view.age = age;
  return view;
}

function validFields(value: ProfileFields) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const { bio, gender, city, school, birthday, age, online } = value;
  return Object.keys(value).every(key => ["bio","gender","city","school","birthday","age","online"].includes(key)) &&
    (bio === undefined || text(bio, 80)) && (gender === undefined || gender === "女" || gender === "男") &&
    (city === undefined || text(city, 16)) && (school === undefined || text(school, 40)) &&
    (age === undefined || validAge(age)) && (online === undefined || typeof online === "boolean") &&
    (birthday === undefined || (typeof birthday === "string" && ageFromBirth("2000-" + birthday) !== null));
}

function validOwner(p: OwnProfile) {
  return validDetails(p.details) && p.name === p.details.name && typeof p.online === "boolean";
}

export function validateProfile(p: ProfileSnapshot, expectedId: string) {
  const optional = (v?: string) => v === undefined || typeof v === "string";
  if (!p || !expectedId.trim() || p.id !== expectedId || !text(p.name, 64) || !p.name.trim() || !text(p.handle, 80) ||
    !optional(p.avatar) || !optional(p.cover) || !optional(p.verified) ||
    (p.level !== undefined && (!Number.isSafeInteger(p.level) || p.level < 0)) ||
    (p.stats !== undefined && (!p.stats || ![p.stats.following, p.stats.fans, p.stats.likes].every(n => Number.isSafeInteger(n) && n >= 0))) ||
    (p.posts !== undefined && (!Array.isArray(p.posts) || !p.posts.every(post => post && text(post.title, 180) && optional(post.image) && optional(post.description))))) {
    throw new RequestError("invalid");
  }
  if (p.kind === "self" ? !validOwner(p) :
    p.kind !== "public" || "details" in p || "privacy" in p || fields.some(field => field in p) || !validFields(p.fields) ||
    !["visible", "restricted", "blocked"].includes(p.access) ||
    ![p.following, p.followsMe, p.signedIn, p.canMessage, p.reported].every(v => typeof v === "boolean") ||
    (p.access !== "visible" && (Object.keys(p.fields).length || p.stats || p.posts || p.canMessage))) {
    throw new RequestError("invalid");
  }
  return p;
}

export function validateReceipt(receipt: ProfileReceipt, id: string, requestId: string) {
  if (receipt?.requestId !== requestId) throw new RequestError("invalid");
  return validateProfile(receipt.profile, id);
}
