# CommentSection 评论区

在工作台 `/comments` 可开关「点击头像或昵称查看个人信息」。可选的 `renderIdentity(user, identity)` 为每条评论和回复提供作者入口，`identity` 包含原昵称和按配置显示的头像。省略时保留原有展示，无需依赖名片。开启后复制示例会同时导入 [UserProfileCard](../UserProfileCard/README.md)。评论与个人信息使用各自的数据源，使用真实账号时两者都要替换，并在切换登录身份时重建资料源。历史评论中的昵称保留发布时快照。

```tsx
<CommentSection
  source={comments}
  viewer={viewer}
  renderIdentity={(user, identity) => (
    <UserProfileCard userId={user.id} source={profiles} trigger={identity}
      triggerLabel={`查看${user.name}的个人信息`} />
  )}
/>
```

从 `uiComponents/CommentSection` 导入。组件只依赖 React、TanStack Query、Ant Design 图标和项目的图片压缩工具（`src/utils/compressImage`，使用 browser-image-compression）。样式随组件导入。支持独立 React 入口，不需要工作台、路由、主题 Provider 或外部 QueryClientProvider。迁移源码到另一仓库时一并复制图片工具并保留相对目录。

```tsx
import { CommentSection } from "./uiComponents/CommentSection";
export default function ProductDiscussion() {
  return <CommentSection contentId="product:42" title="商品讨论" authorId="merchant:7" />;
}
```

未传 source 时，组件创建实例内的内存数据源，默认以演示用户参与，重新挂载会重置。显式传入 viewer={null} 表示游客。每个业务对象使用稳定的 contentId，authorId 标识有管理权的作品作者。传入 viewer、onLogin 或 loginUrl 对接自己的登录系统，ban.until 为毫秒时间戳，onAppeal 接收申诉说明。

后端实现 types.ts 中的 CommentSource。list 提供主评论、匹配的楼内预览及下一批位置，replies 独立加载楼内回复。locate 根据 ID 取回目标与所属主评论；链接、搜索上下文、通知和提交操作前的状态核对都使用它。activity 返回当前用户可见的通知、举报、屏蔽名单和发言时间。upload 返回可持久访问的图片地址。act 处理投票、发言、审核、举报及删除。可注入宿主项目的 HTTP 客户端，前端不绑定数据库类型。

服务端从认证会话校验角色、所属作品、封禁、编辑期限和操作范围。个人隐藏单独存储；管理员或作者删除单条时写软删除标记，保留楼内回复。整楼移除只对管理员开放。发布操作以 submissionId 去重，审核结果同时覆盖文字和图片，修改稿通过后替换原文。模拟数据源的审核结果用于演示，生产环境需接入实际审核服务。自定义链接可用 linkFor 和 initialCommentId 对接宿主路由。

参数类型见 CommentSectionProps。默认触底加载，一批 6 条主评论，每楼预览 2 条、追加 20 条回复。slowSeconds 为 0 时关闭慢速模式，editMinutes 默认为 15。media 和 replyMedia 独立设置格式、大小、张数和纯图片发布；上传提示中的 {maxMB} 会替换为实际限制。默认使用系统 Unicode 表情。

## 从零条评论开始

在「评论区 → 预览与参数」勾选「模拟暂无评论」。可直接修改「无评论提示」和「筛选无结果提示」。勾选后复制的示例会使用 `createCommentMockSource({ seed: false })`，可以发表第一条评论。退出模拟后恢复示例数据，未提交的草稿不会跨数据源保留。

独立使用内置 Mock 时，也可以直接传空数组。

```tsx
<CommentSection
  contentId="article:42"
  initialComments={[]}
  emptyText="还没有人评论哦，请在这里留下属于你的话语吧！"
  noResultsText="没有匹配的评论或回复"
/>
```

`initialComments` 仅在初始化内置 Mock 时读取。传入自定义 `source` 后，由 `list` 决定是否为空。首次请求成功且没有讨论时，返回 `{ items: [], total: 0, next: null }`。搜索或只看作者无匹配时使用 `noResultsText`。评论关闭或当前用户被禁言时显示「暂无评论」。加载失败保留重试入口，定位失效评论时提示已移除或无法查看。

## 切换到业务接口

调试页复制出的代码使用 `createCommentMockSource`。在真实项目中注入 HTTP 数据源，把 `viewer` 绑定到当前会话，保留复制出的外观和交互参数，去除模拟身份和模拟登录按钮。只使用 Mock 时不依赖 Axios 和 Zod。

```tsx
import { CommentSection, type CommentUser } from "./uiComponents/CommentSection";
import { createHttpCommentSource } from "./api/comments";

const source = createHttpCommentSource();

export function ProductDiscussion({ viewer }: { viewer: CommentUser | null }) {
  return <CommentSection
    contentId="product:42" authorId="merchant:7" source={source}
    viewer={viewer} loginUrl="/login" loading="lazy" pageSize={10}
  />;
}
```

外部数据源未提供 `viewer` 时按游客显示，未提供 `authorId` 时不启用“只看作者”。HTTP 适配器要求非空的 `contentId`。每个作品沿用同一 ID。会话凭据由宿主配置，适配器不会发送 viewer、用户角色、作者身份或审核规则。

适配器复用 [共享 Axios](../../services/README.md)。默认路径为 `/api/comments`，传 `createHttpCommentSource("v2/comments")` 可改为 `/api/v2/comments`。以下都是 POST 请求，每次均包含 `contentId`，除上传外使用 JSON。响应体直接返回表中数据，错误用非 2xx 和 `{ "message": "可展示的说明" }` 表示。

| 相对路径 | 其余请求字段 | 成功响应 |
| --- | --- | --- |
| `list` | `filter, offset, limit, preview` | `{ items: CommentThread[], total, next }` |
| `replies` | `parentId, filter, offset, limit` | `{ items: CommentItem[], next }` |
| `locate` | `id, preview` | 含目标评论的楼层。目标不可见时返回 JSON null 或 HTTP 204 |
| `activity` | 无 | `{ muted, notifications, reports, nextPostAt: { main, reply } }` |
| `act` | `command`，含操作类型和所需字段 | `{ id }` 或 HTTP 204。发布时建议返回实际评论 ID |
| `upload` | 表单字段 `file`，和 `contentId` 一起以 multipart/form-data 发送 | `{ url, name }` |

`filter` 包含 `search`、`authorOnly` 和 `sort`。偏移量从 0 开始，`next` 是严格递增的下一批偏移，结束用 null。ID 为字符串，时间为毫秒时间戳。可选字段无值时省略。查看 [操作和数据类型](./types.ts) 与 [响应校验](../../types/commentApi.ts)。接口格式不一致时，在 [适配器](../../api/comments.ts) 中完成转换。
