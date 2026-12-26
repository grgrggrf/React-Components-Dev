import { RequestError } from "../../utils/network/request.ts";
import { projectFields, validDetails } from "./profile.ts";
import type { ProfileDetails, ProfileIdentity, ProfileMockOptions, ProfileSnapshot, ProfileSource } from "./types";

// 资源随目录迁移。使用 Vite 的静态 URL 解析，避免依赖站点根路径。
const sea = new URL("./art/sea.svg?no-inline", import.meta.url).href;
const evening = new URL("./art/evening.svg?no-inline", import.meta.url).href;
export const profileMembers = [
  { id: "lin", name: "林小满", avatar: new URL("./art/lin.svg?no-inline", import.meta.url).href },
  { id: "man", name: "周木", avatar: new URL("./art/man.svg?no-inline", import.meta.url).href },
  { id: "cat", name: "橘子汽水", avatar: new URL("./art/cat.svg?no-inline", import.meta.url).href },
  { id: "me", name: "许知夏", avatar: new URL("./art/me.svg?no-inline", import.meta.url).href },
];

const samples = [
  ["xiaoman", "杭州", "带着相机去散步，记录海风和山野。", "海岚美术学院", "海边慢行的第三天", "在日落前翻过这座山"],
  ["zhoumu", "厦门", "自由插画师，喜欢画旧房子和路过的猫。", "滨海设计学院", "山色入暮", "用色彩留住海风"],
  ["orange_soda", "", "", "", "", ""],
  ["zhixia", "苏州", "收集生活里的小小瞬间。", "江南艺术学院", "回家路上的晚霞", "海边的晴天"],
];

function createMember(person: Pick<ProfileIdentity, "id" | "name" | "avatar">, index: number, own: boolean) {
  const [handle, city, bio, school, first, second] = samples[index];
  const details: ProfileDetails = {
    name: person.name, city, school, bio, gender: index === 1 ? "男" : "女",
    birth: "2001-05-16", age: null,
    privacy: {
      gender: index === 1 ? "all" : "me", birth: "me", age: "me", school: own ? "me" : "mutual",
      city: own ? "fans" : "all", online: index === 0 ? "all" : "mutual", bio: "all",
    },
  };
  const identity: ProfileIdentity = {
    id: person.id, name: person.name, avatar: person.avatar,
    handle: person.id === profileMembers[index].id ? handle : "user_" + person.id,
    level: [5, 2, 0, 3][index], verified: index === 0 ? "摄影创作者" : index === 3 ? "创作者认证" : undefined,
    cover: index === 1 ? evening : sea,
  };
  return {
    identity, details, online: index !== 1, restricted: index === 2,
    following: index === 1, followsMe: index === 1 || index === 2, blocked: false, reported: false,
    stats: {
      following: [126,308,42,87][index], fans: [12806,3426,18,269][index], likes: [86420,19725,37,1386][index],
    },
    posts: first ? [
      { title: first, image: identity.cover, description: "昨天 · 362 赞" },
      { title: second, image: index === 1 ? sea : evening, description: "上周 · 218 赞" },
    ] : [],
  };
}

const mockSources = new WeakSet<ProfileSource>();
export function isProfileMock(source: ProfileSource) {
  return mockSources.has(source);
}

/** 一个实例对应一个登录身份，供同页多个头像和名片共用。 */
export function createProfileMock(options: ProfileMockOptions = {}): ProfileSource {
  const { viewerId = "me", members = profileMembers, empty } = options;
  const users = new Map(members.map((person, i) => {
    const own = person.id === viewerId;
    const known = profileMembers.findIndex(p => p.id === person.id);
    return [person.id, createMember(person, own ? 3 : known >= 0 ? known : i % 3, own)] as const;
  }));
  const records = new Map<string, string>();
  function load(id: string): ProfileSnapshot | null {
    const row = users.get(id);
    if (!row || empty) return null;
    const { identity, online, stats, posts, details, blocked, reported, restricted } = row;
    const base = { ...identity, name: details.name };
    if (viewerId === id) return { ...base, kind: "self", details: structuredClone(details), online, stats: { ...stats }, posts };
    const following = !!viewerId && row.following;
    const followsMe = !!viewerId && row.followsMe;
    const access = blocked ? "blocked" : restricted ? "restricted" : "visible";
    const fields = access === "visible" ? projectFields(details, online, following ? followsMe ? "mutual" : "fans" : "all") : {};
    return {
      ...base, kind: "public", signedIn: !!viewerId, fields, access, following, followsMe, reported,
      canMessage: access === "visible" && !!viewerId, ...(access === "visible" && { stats: { ...stats }, posts }),
    };
  }
  function receipt(id: string, requestId: string) {
    if (records.get(requestId) !== id) throw new RequestError(409);
    const profile = load(id);
    if (!profile) throw new RequestError(404);
    return { requestId, profile };
  }
  const source: ProfileSource = {
    async load(id, signal) {
      signal.throwIfAborted();
      return load(id);
    },
    async check(id, requestId, signal) {
      signal.throwIfAborted();
      return records.has(requestId) ? receipt(id, requestId) : "missing";
    },
    async commit({ userId, requestId, action }, signal) {
      signal.throwIfAborted();
      if (!viewerId) throw new RequestError(401);
      if (!requestId) throw new RequestError(400);
      if (records.has(requestId)) return receipt(userId, requestId);
      const row = users.get(userId);
      if (!row || empty) throw new RequestError(404);
      const viewer = users.get(viewerId);
      if ((action.type === "save") !== (userId === viewerId)) throw new RequestError(403);
      switch (action.type) {
        case "save":
          if (!validDetails(action.details)) throw new RequestError(400);
          row.details = structuredClone(action.details);
          break;
        case "follow":
          if (row.blocked) throw new RequestError(403);
          if (row.following !== action.enabled) {
            const change = action.enabled ? 1 : -1;
            row.stats.fans += change;
            if (viewer) viewer.stats.following += change;
            row.following = action.enabled;
          }
          break;
        case "block":
          if (action.enabled) {
            if (row.following) {
              row.stats.fans--;
              if (viewer) viewer.stats.following--;
            }
            if (row.followsMe) {
              row.stats.following--;
              if (viewer) viewer.stats.fans--;
            }
            row.following = row.followsMe = false;
          }
          row.blocked = action.enabled;
          break;
        case "report":
          if (row.reported) throw new RequestError(409);
          if (!action.reason.trim() || action.description.length > 160 ||
            (action.reason === "其他" && !action.description.trim())) throw new RequestError(400);
          row.reported = true;
          break;
        case "message":
          if (row.blocked || row.restricted) throw new RequestError(403);
          if (!action.text.trim() || action.text.length > 80) throw new RequestError(400);
          break;
        default:
          throw new RequestError(400);
      }
      records.set(requestId, userId);
      return receipt(userId, requestId);
    },
  };
  mockSources.add(source);
  return source;
}
