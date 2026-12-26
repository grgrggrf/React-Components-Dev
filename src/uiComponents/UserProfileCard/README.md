# 个人信息卡 UserProfileCard

工作台进入「社区互动 → 个人信息卡」或打开 `/user-profile-card`。四个场景共用同一个组件。本人可以编辑资料，头像或昵称打开名片，窄屏自动切到底部面板。「预览名片」使用当前草稿，切换访客、粉丝、互关、自己四种视角不会提交。点击「复制组件」会带上样式、场景、数据来源和触发方式，保留示例身份与空状态开关，不复制输入过的真实资料、私信或举报内容。

## 独立接入

从 `uiComponents/UserProfileCard` 导入，保留本目录（含 `art`、CSS Modules）及以下相对目录。

- `shared/icons`（含图稿与资源）、`shared/network/context.ts`、`shared/records/createRecordId.ts`。
- `utils/network/request.ts`、`utils/delay`、`utils/clampFinite`、`utils/clamp`、`utils/resolveHttpUrl`。
- 使用项目已有的 React、React DOM、Ant Design、React Hook Form。打包工具须支持 CSS Modules 与 `new URL(..., import.meta.url)`，示例图使用 Vite 的 `?no-inline`。可选的主题变量取自宿主，不需要工作台、路由、QueryClient 或网络模拟 Provider。
- 头像列表的复制示例组合了 [MemberAvatar](../MemberAvatar/README.md)，迁移该示例时一并带走它的依赖。下例使用文字入口，可直接独立使用。

```tsx
import { useState } from "react";
import { createProfileMock, UserProfileCard } from "./uiComponents/UserProfileCard";

export default function Example() {
  const [source] = useState(() => createProfileMock());
  return <>
    <UserProfileCard userId="me" variant="editor" source={source} />
    <UserProfileCard userId="lin" trigger={<strong>林小满</strong>}
      triggerLabel="查看林小满的个人信息" source={source} />
  </>;
}
```

`mock.ts` 的 `createProfileMock({ viewerId, members, empty })` 在内存中模拟一次登录会话。`viewerId` 默认为 `"me"`，传 `null` 表示游客。`members` 可传 `{ id, name, avatar? }[]` 以匹配评论作者。预设的 `lin` 未关注，`man` 互关，`cat` 资料受限且关注了当前用户。`empty: true` 令读取成功返回 `null`。同一个实例共享已提交的变更，再次加载可见。页面刷新或更换实例会清空模拟数据。

## 参数和行为

| 参数 | 用法 |
| --- | --- |
| `userId`、`source` | 必填目标用户 ID。省略数据源或传 `"mock"` 使用独立示例。多个入口共用同一个稳定的 `ProfileSource`。账号改变时更换实例，卸载上一账号的编辑状态。 |
| `variant` | `card` 标准，`compact` 紧凑无封面，`editor` 本人直接进入编辑。后端返回公共资料时只显示访客名片。 |
| `trigger`、`triggerLabel`、`defaultOpen` | 不传入口直接展示。传非交互内容后用按钮触发，默认关闭，打开时才加载。仅图形入口应提供可读名称，避免嵌套链接、按钮或可编辑头像。 |
| `presentation` | 触发式名片支持 `auto`、`popover`、`sheet`。默认在小于 640px 的浏览器视口使用底部面板。桌面从名片进入编辑使用弹窗。 |
| `theme`、`accent` | `auto` 跟随应用主题和宿主的 `color-scheme`，也可固定 `light`、`dark`。主题色为六位十六进制，默认 `#1677ff`。 |
| `width`、`radius`、`avatarSize` | 名片宽 260–480px，默认 338px，紧凑版 304px。圆角 0–32px，默认 18px。标准名片头像 44–100px，默认 78px。编辑器适应容器，最宽 680px，底部面板随屏幕收窄。 |
| `showCover`、`showStats`、`showCity`、`allowMessage` | 默认开启。控制封面、统计、城市和私信入口，实际数据及权限仍由服务端决定。 |
| `emptyText`、`timeoutMs`、`readRetries` | 用户不存在时的文案。单次请求默认 10000ms，读取与核对默认不重试，最多自动重试 3 次。写入不自动重试。 |
| `onLogin`、`onVisit`、`onMessage` | 接管登录、个人主页、私信。未提供时游客看到登录提示，主页展示可见作品，允许私信时在卡内提交短消息。 |
| `onCommitted` | 收到有效回执后传回最新资料和动作名，供宿主更新头像列表、昵称和计数。 |

本人可改昵称、签名、性别、生日、年龄、学校、城市。性别选择保密后对外隐藏。填写生日后按本地日历计算周岁，点击「手动填写」会清空生日，保存前可取消。无生日时允许年龄为空或填写 0–130 的整数。签名、性别、生日、年龄、学校、城市、在线状态可分别设置 `all` 所有人、`fans` 含互关的粉丝、`mutual` 互关、`me` 本人。本人可以看完整日期，其他人最多看到月日，同时放开年龄可能暴露出生年份。用户名、会员等级、认证、在线状态、统计和作品由数据源提供。

## 接入业务 API

完整请求、回执和状态见 [types.ts](types.ts)。下例可放在 `src/api/profiles.ts`。路径是建议的 HTTP 契约，仓库未提供服务端实现。通过 `source={profileSource}` 显式替换 Mock，按后端实际结构适配响应。

```ts
import { axiosInstance } from "../services/axios";
import type { ProfileReceipt, ProfileSnapshot, ProfileSource } from "../uiComponents/UserProfileCard";

export const profileSource: ProfileSource = {
  async load(userId, signal) {
    return (await axiosInstance.get<ProfileSnapshot | null>("/profiles/view", {
      params: { userId }, signal,
    })).data;
  },
  async commit(command, signal) {
    return (await axiosInstance.post<ProfileReceipt>("/profiles/actions", command, { signal })).data;
  },
  async check(userId, requestId, signal) {
    return (await axiosInstance.get<ProfileReceipt | "pending" | "missing">("/profiles/receipt", {
      params: { userId, requestId }, signal,
    })).data;
  },
};
```

1. 服务端根据已认证会话确定操作者，`userId` 只指定被访问者。本人返回 `kind: "self"` 和 `details`。访客返回 `kind: "public"`，按实时关注关系裁剪 `fields`，生日格式为 `MM-DD`。禁止把完整生日或隐私策略发给访客。受限和已拉黑时返回空 `fields`，不返回统计与作品，关闭私信。页面只用 `projectFields` 做本人预览和 Mock 投影。
2. 写入提交 `{ userId, requestId, action }`。`save` 仅允许本人修改 `ProfileDetails`，`follow` 和 `block` 传目标状态 `enabled`，`report` 传 `reason/description`，`message` 传 `text`。服务端校验身份、可写字段、内容、拉黑关系、限流和审核。按会话、目标和请求标识幂等处理，拒绝同一标识的不同请求。成功返回 `{ requestId, profile }`，重新计算可见字段与双方计数。
3. 核对接口也须验证身份。已完成返回回执，处理中返回 `"pending"`，仅确认没有执行时返回 `"missing"`。读取失败抛出错误，缺少账号时读取返回 `null`。不要把超时、拒绝访问或服务器异常转换成空数据。资料响应应避免跨账号缓存，日志不要记录敏感字段和私信。

## 异常模拟

在「网络与异常模拟」选择读取资料、保存资料、关注操作、拉黑操作、发送私信、举报用户或核对操作。模拟默认关闭。读取演示可在应用故障后点击「重新加载」或打开新名片。写入遇到超时、回执丢失或服务器错误会保留当前输入并暂停重复提交，点击「核对结果」后按结果完成、继续等待或用原标识重试。退出核对会提示风险。切换场景、关闭弹层或离开页面不会把草稿写入本地存储。
