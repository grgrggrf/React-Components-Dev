import { demoViewer, isStaff } from "./types.ts";
import { commentId } from "./identifier.ts";
import type {
  CommentActivity,
  CommentBody,
  CommentCommand,
  CommentContext,
  CommentFilter,
  CommentItem,
  CommentSource,
  CommentUser,
  ReviewState,
} from "./types";

interface Stored extends CommentBody {
  id: string;
  parentId?: string;
  user: CommentUser;
  createdAt: number;
  likes: number;
  review: ReviewState;
  pinned?: boolean;
  edited?: boolean;
  removed?: string;
  treeRemoved?: boolean;
  revision?: { body: CommentBody; review: ReviewState };
  votes: Map<string, -1 | 0 | 1>;
  hidden: Set<string>;
}
export interface CommentMockOptions {
  seed?: boolean;
  initialComments?: readonly { author: string; text: string }[];
  review?: ReviewState | "automatic" | "timeout";
  failFirstList?: boolean;
  loseFirstReceipt?: boolean;
  failFirstUpload?: boolean;
}
function record(
  id: string,
  user: CommentUser,
  text: string,
  minutes: number,
  likes: number,
  parentId?: string,
): Stored {
  return {
    id,
    user,
    text,
    parentId,
    likes,
    createdAt: Date.now() - minutes * 60000,
    images: [],
    spoiler: false,
    review: "approved",
    votes: new Map(),
    hidden: new Set(),
  };
}
function seeds(authorId: string) {
  const names = [
    "海岸放映室",
    "白露",
    "陈川",
    "阿禾",
    "松间",
    "小牧",
    "陆洲",
    "郁青",
  ];
  const messages = [
    "谢谢大家陪我们看到这里。片尾的灯是守塔人亲手点亮的。",
    "原本以为是风，回看才发现是他回来了。",
    "有人知道片尾的钢琴曲叫什么吗？",
    "夜里的海真漂亮。",
    "戴上耳机，还能听见远处的船笛。",
    "这一段让我想起第一集。",
    "很喜欢留给片尾的安静。",
    "好奇下一封信会寄给谁。",
  ];
  const rows = names.map((name, i) =>
    record(
      String(i + 1),
      { id: i ? String(1001 + i) : authorId, name },
      messages[i],
      120 - i * 15,
      38 - i * 5,
    ),
  );
  rows[0].pinned = true;
  const lines = [
    "你听得好仔细！那是现场原声。",
    "难怪听起来这么近。",
    "准备戴上耳机重看。",
    "钢琴和海浪声混在一起很好听。",
    "我在片尾也听到了。",
    "上一集也出现过这扇门。",
    "谢谢分享这个细节。",
    "好期待幕后花絮。",
  ];
  for (let i = 0; i < 26; i++)
    rows.push(
      record(
        "r" + i,
        i === 2 ? demoViewer : rows[i % 8].user,
        lines[i % 8],
        28 - i,
        0,
        "2",
      ),
    );
  return rows;
}
function room(rows: Stored[]) {
  return {
    rows,
    muted: new Map<string, Set<string>>(),
    read: new Map<string, Set<string>>(),
    reports: new Map<
      string,
      { id: string; by: string; reason: string; closed: boolean }
    >(),
    receipts: new Map<string, string>(),
    times: new Map<string, { main: number; reply: number }>(),
    appeals: new Map<string, string>(),
  };
}
function setFor(map: Map<string, Set<string>>, key: string) {
  let set = map.get(key);
  if (!set) {
    set = new Set();
    map.set(key, set);
  }
  return set;
}
const emptyFilter: CommentFilter = {
  search: "",
  authorOnly: false,
  sort: "hot",
};
export interface CommentMockSource extends CommentSource {
  readonly isMock: true;
  configure(options: CommentMockOptions): void;
  simulateRemoval(
    ctx: CommentContext,
    role: "作者" | "管理员" | "审核系统",
  ): string | undefined;
}
export function createCommentMockSource(
  options: CommentMockOptions = {},
): CommentMockSource {
  const rooms = new Map<string, ReturnType<typeof room>>();
  const listeners = new Set<(contentId: string) => void>();
  let listError = options.failFirstList,
    uploadError = options.failFirstUpload,
    receiptLost = options.loseFirstReceipt;
  function state(c: CommentContext) {
    let value = rooms.get(c.contentId);
    if (!value) {
      const initial = options.initialComments?.map(({ author, text }, i) =>
        record(String(i + 1), { id: "reader-" + i, name: author }, text, 15 + i * 22, Math.max(0, 8 - i * 2)));
      value = room(options.seed === false ? [] : initial ?? seeds(c.authorId));
      rooms.set(c.contentId, value);
    }
    return value;
  }
  function access(c: CommentContext) {
    const db = state(c),
      uid = c.viewer?.id ?? "",
      staff = isStaff(c.viewer),
      muted = db.muted.get(uid);
    const reason = (r: Stored) =>
      r.removed ||
      (r.hidden.has(uid)
        ? "该评论已对你隐藏"
        : muted?.has(r.user.id)
          ? "已屏蔽此用户的评论"
          : "");
    const allowed = (r: Stored) =>
      r.review === "approved" || staff || r.user.id === uid;
    const find = (id: string) => db.rows.find((r) => r.id === id);
    const children = (id: string) => db.rows.filter((r) => r.parentId === id);
    function project(r: Stored): CommentItem {
      const removed = reason(r),
        own = r.user.id === uid || staff;
      const base = {
        id: r.id,
        parentId: r.parentId,
        createdAt: r.createdAt,
        review: r.review,
        vote: r.votes.get(uid) ?? 0,
      };
      if (removed)
        return {
          ...base,
          user: { id: "", name: "" },
          text: "",
          images: [],
          spoiler: false,
          likes: 0,
          dislikes: 0,
          removed,
        };
      return {
        ...base,
        user: {
          id: r.user.id,
          name: r.user.name,
          avatar: r.user.avatar,
          role: r.user.role,
        },
        text: r.text,
        images: r.images,
        spoiler: r.spoiler,
        pinned: r.pinned,
        edited: r.edited,
        editReview: own ? r.revision?.review : undefined,
        editDraft: own ? r.revision?.body : undefined,
        likes: r.likes + [...r.votes.values()].filter((v) => v === 1).length,
        dislikes: [...r.votes.values()].filter((v) => v === -1).length,
        reported: db.reports.has(JSON.stringify([uid, r.id])),
      };
    }
    function matches(r: Stored, f: CommentFilter) {
      const term = f.search.trim().toLowerCase();
      return (
        !reason(r) &&
        allowed(r) &&
        (!f.authorOnly || r.user.id === c.authorId) &&
        (!term ||
          r.user.id.toLowerCase() === term.replace(/^uid\s*[:：]?\s*/, "") ||
          r.user.name.toLowerCase().includes(term) ||
          r.text.toLowerCase().includes(term))
      );
    }
    function current(id: string) {
      const r = find(id);
      if (
        !r ||
        !allowed(r) ||
        r.treeRemoved ||
        (r.parentId && find(r.parentId)?.treeRemoved) ||
        reason(r)
      )
        throw Error(r?.removed || "该评论已移除或不可见");
      return r;
    }
    return {
      db,
      uid,
      staff,
      find,
      children,
      project,
      matches,
      current,
      allowed,
      reason,
    };
  }
  function times(c: CommentContext): CommentActivity["nextPostAt"] {
    const t = state(c).times.get(c.viewer?.id ?? "") ?? { main: 0, reply: 0 },
      gap = c.slowSeconds * 1000;
    const latest = Math.max(t.main, t.reply);
    return {
      main: (c.sharedInterval ? latest : t.main) + gap,
      reply: (c.sharedInterval ? latest : t.reply) + gap,
    };
  }
  return {
    isMock: true,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    configure(next) {
      if (next.failFirstList !== options.failFirstList)
        listError = next.failFirstList;
      if (next.failFirstUpload !== options.failFirstUpload)
        uploadError = next.failFirstUpload;
      if (next.loseFirstReceipt !== options.loseFirstReceipt)
        receiptLost = next.loseFirstReceipt;
      options = { ...next };
    },
    simulateRemoval(c, role) {
      const a = access(c),
        row = a.db.rows.find(
          (r) =>
            !r.parentId &&
            !r.pinned &&
            r.user.id !== c.viewer?.id &&
            a.matches(r, emptyFilter) &&
            (role !== "作者" || !isStaff(r.user)),
        );
      if (row) row.removed = "该评论已被" + role + "移除";
      return row?.user.name;
    },
    async list(c, f, offset, limit, preview) {
      if (listError) {
        listError = false;
        throw Error("评论暂时加载失败");
      }
      const a = access(c);
      const threads = a.db.rows
        .filter((r) => !r.parentId && !r.treeRemoved && a.allowed(r))
        .map((r) => {
          const replies = a
            .children(r.id)
            .filter((child) => a.matches(child, f));
          if (
            !a.matches(r, f) &&
            !replies.length &&
            !(r.removed && !f.search && !f.authorOnly)
          )
            return null;
          const root = a.project(r);
          return {
            thread: {
              root,
              replies: replies.slice(0, preview).map(a.project),
              replyCount: replies.length,
            },
            rank: r.likes + [...r.votes.values()].filter((v) => v === 1).length,
            pinned: !!r.pinned,
          };
        })
        .filter((t) => t !== null)
        .sort(
          (a, b) =>
            Number(b.pinned) - Number(a.pinned) ||
            (f.sort === "hot" ? b.rank - a.rank : 0) ||
            b.thread.root.createdAt - a.thread.root.createdAt,
        );
      return {
        items: threads.slice(offset, offset + limit).map((t) => t.thread),
        total: threads.length,
        next: offset + limit < threads.length ? offset + limit : null,
      };
    },
    async replies(c, id, f, offset, limit) {
      const a = access(c),
        parent = a.find(id);
      if (!parent || parent.treeRemoved || !a.allowed(parent))
        throw Error("讨论已移除");
      const rows = a.children(id).filter((r) => a.matches(r, f));
      return {
        items: rows.slice(offset, offset + limit).map(a.project),
        next: offset + limit < rows.length ? offset + limit : null,
      };
    },
    async locate(c, id, preview) {
      const a = access(c),
        r = a.find(id),
        parent = r?.parentId ? a.find(r.parentId) : r;
      if (
        !r ||
        !parent ||
        parent.treeRemoved ||
        !a.allowed(r) ||
        !a.allowed(parent)
      )
        return null;
      const children = a
        .children(parent.id)
        .filter((x) => a.matches(x, emptyFilter) || x === r);
      return {
        root: a.project(parent),
        replies: children
          .slice(0, Math.max(preview, children.indexOf(r) + 1))
          .map(a.project),
        replyCount: children.length,
        removalReplyCount: a.staff
          ? a.children(parent.id).filter((r) => !r.removed).length
          : undefined,
      };
    },
    async activity(c) {
      const a = access(c),
        ids = a.db.muted.get(a.uid);
      return {
        muted: [
          ...new Map(
            a.db.rows
              .filter((r) => ids?.has(r.user.id))
              .map((r) => [r.user.id, { id: r.user.id, name: r.user.name }]),
          ).values(),
        ],
        notifications: a.db.rows
          .filter(
            (r) =>
              r.parentId &&
              a.find(r.parentId)?.user.id === a.uid &&
              r.user.id !== a.uid &&
              r.review === "approved" &&
              !ids?.has(r.user.id),
          )
          .map((r) => ({
            id: r.id,
            text: r.removed ? "该回复已移除" : r.user.name + " 回复了你",
            read: !!a.db.read.get(a.uid)?.has(r.id),
          }))
          .reverse(),
        reports: a.staff
          ? [...a.db.reports.values()]
              .filter((r) => !r.closed && !a.find(r.id)?.removed)
              .map((r) => ({
                id: r.id,
                text: a.find(r.id)?.text ?? "",
                reason: r.reason,
              }))
          : [],
        nextPostAt: times(c),
      };
    },
    async act(c, cmd: CommentCommand) {
      const a = access(c),
        u = c.viewer;
      if (!u) throw Error("您还未登录，请先登录");
      if (cmd.type === "mute" || cmd.type === "unmute") {
        const ids = setFor(a.db.muted, u.id);
        if (cmd.type === "mute") ids.add(cmd.userId);
        else ids.delete(cmd.userId);
        return;
      }
      if (cmd.type === "read") {
        setFor(a.db.read, u.id).add(cmd.id);
        return;
      }
      if (cmd.type === "appeal") {
        a.db.appeals.set(u.id, cmd.reason);
        return;
      }
      if (c.readOnly) throw Error("评论区已关闭");
      if (cmd.type === "publish") {
        const key = JSON.stringify([u.id, cmd.submissionId]);
        const previous = a.db.receipts.get(key);
        if (previous) return { id: previous };
        if (u.ban && u.ban.until > Date.now()) throw Error("账号已被限制发言");
        const mode = options.review ?? "automatic";
        const delayed = mode === "automatic" || mode === "timeout";
        const status: ReviewState = delayed ? "pending" : mode;
        const id = cmd.editId ?? commentId();
        if (cmd.editId) {
          const r = a.current(cmd.editId);
          if (
            r.user.id !== u.id ||
            (r.review !== "rejected" &&
              (!c.editMinutes ||
                Date.now() > r.createdAt + c.editMinutes * 60000)) ||
            r.revision?.review === "pending"
          )
            throw Error("当前无法编辑这条评论");
          if (r.review === "rejected")
            Object.assign(r, cmd.body, { review: status });
          else if (status === "approved")
            Object.assign(r, cmd.body, { edited: true, revision: undefined });
          else r.revision = { body: cmd.body, review: status };
        } else {
          const kind = cmd.parentId ? "reply" : "main";
          if (Date.now() < times(c)[kind]) throw Error("请等待发言间隔结束");
          if (cmd.parentId) {
            const parent = a.current(cmd.parentId);
            if (parent.parentId || parent.review !== "approved")
              throw Error("当前无法回复");
          }
          a.db.rows.push({
            ...record(id, u, cmd.body.text, 0, 0, cmd.parentId),
            ...cmd.body,
            review: status,
          });
          const last = a.db.times.get(u.id) ?? { main: 0, reply: 0 };
          last[kind] = Date.now();
          a.db.times.set(u.id, last);
        }
        a.db.receipts.set(key, id);
        if (delayed) {
          const row = a.find(id)!;
          const revision = row.revision;
          setTimeout(
            () => {
              if (row.removed || row.treeRemoved || row.revision !== revision)
                return;
              if (revision?.review === "pending") {
                Object.assign(row, revision.body, {
                  edited: true,
                  revision: undefined,
                });
              } else if (!revision && row.review === "pending") {
                row.review = "approved";
              } else return;
              for (const listener of listeners) listener(c.contentId);
            },
            mode === "timeout" ? 6000 : 850,
          );
        }
        if (receiptLost) {
          receiptLost = false;
          throw Error("发送回执丢失，可重试确认");
        }
        return { id };
      }
      if (!("id" in cmd)) return;
      const existing = a.find(cmd.id);
      const r =
        cmd.type === "delete" &&
        cmd.scope === "thread" &&
        a.staff &&
        existing &&
        !existing.treeRemoved
          ? existing
          : a.current(cmd.id);
      if (cmd.type === "vote") {
        r.votes.set(u.id, cmd.value);
        return;
      }
      if (cmd.type === "report") {
        if (u.id === r.user.id) throw Error("不能举报自己的评论");
        a.db.reports.set(JSON.stringify([u.id, r.id]), {
          id: r.id,
          by: u.id,
          reason: cmd.reason,
          closed: false,
        });
        return;
      }
      if (cmd.type === "review") {
        if (!a.staff) throw Error("需要管理员权限");
        if (r.revision?.review === "pending") {
          if (cmd.approve)
            Object.assign(r, r.revision.body, {
              edited: true,
              revision: undefined,
            });
          else r.revision.review = "rejected";
        } else if (r.review === "pending")
          r.review = cmd.approve ? "approved" : "rejected";
        return;
      }
      if (cmd.type === "resolveReport") {
        if (!a.staff) throw Error("需要管理员权限");
        for (const report of a.db.reports.values())
          if (report.id === cmd.id) report.closed = true;
        if (cmd.remove) r.removed = "该评论已被管理员移除";
        return;
      }
      if (cmd.type === "delete") {
        if (cmd.scope === "personal") {
          r.hidden.add(u.id);
          return;
        }
        if (!a.staff && (u.id !== c.authorId || isStaff(r.user)))
          throw Error("没有删除权限");
        if (cmd.scope === "thread") {
          if (!a.staff || r.parentId) throw Error("仅管理员可移除整个讨论");
          if (
            a.children(r.id).filter((child) => !child.removed).length !==
            cmd.expectedReplies
          )
            throw Error("楼内回复数已变化，请重新确认");
          r.treeRemoved = true;
          for (const child of a.children(r.id))
            child.removed = "该讨论已被管理员移除";
        }
        r.removed = "该评论已被" + (a.staff ? "管理员" : "作者") + "移除";
      }
    },
    async upload(_c, file) {
      if (uploadError) {
        uploadError = false;
        throw Error("图片上传失败，请重试");
      }
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(Error("文件读取失败"));
        reader.readAsDataURL(file);
      });
      return { url, name: file.name };
    },
  };
}
