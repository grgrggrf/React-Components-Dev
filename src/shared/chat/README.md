# 聊天框

在工作台的「输入与选择 → 聊天框」选择场景，打开「参数与复制」，调整后点击「复制组件」。把整段代码粘贴到 `src/Example.tsx` 即可渲染。放到其他目录时，按文件位置调整第一行导入路径。示例只导入当前选中的组件。

| 场景 | 入口 | 常用配置 |
| --- | --- | --- |
| 人与人 | [PeerChat](../../uiComponents/PeerChat/index.tsx) | `mode="direct"` 私聊、`mode="group"` 群聊，`readReceipts` 已读回执，`allowRecall` 撤回 |
| 用户与客服 | [SupportChat](../../uiComponents/SupportChat/index.tsx) | `mode` 支持 `human`、`bot`、`ai`，`allowHandoff` 转人工，`order` 订单，`questions` 快捷问题，`agentNames` 客服名称 |
| 人与 AI | [AIChat](../../uiComponents/AIChat/index.tsx) | `assistantName` 助手名称，`replyStyle` 回复风格，`userBubble` 我的气泡底色，`bothBubbles` 双侧气泡，`showActions` 消息操作 |

```tsx
import { PeerChat } from "./uiComponents/PeerChat";

export default function Example() {
  return <PeerChat mode="group" userName="小林" fontSize={16} bubbleRadius={12} maxFileMB={10} />;
}
```

- 三个入口都支持 `theme`、`accent`、`height`、`showAvatar`、`showTime`、`emoji`、`files` 和 `sendShortcut`。主题默认继承页面的 `color-scheme`。回车发送，Shift + Enter 换行，设为 `"Ctrl"` 时改用 Ctrl 或 ⌘ + Enter 发送。
- AI 对话默认自行管理设置。传入 `onSettingsChange` 后，调用方需要把回调收到的部分配置合并到当前属性中。
- 默认使用 `source="mock"`。对话、草稿和本地附件保留在当前实例内，卸载或切换模式后重置。AI 逐字回复、已读和客服转接均为本地模拟。
- 跨项目迁移时保留所选入口目录、`src/shared/chat`、`src/shared/icons` 及其样式和资源，以及 `src/utils` 下的 `clamp`、`clampFinite`、`copyText`、`delay`、`resolveHttpUrl`。采用 React 19、TypeScript 和 `es-toolkit`，构建工具须支持 CSS Modules 和 CSS 嵌套。无需工作台、`pages`、其他聊天入口或全局主题组件。

## 替换数据源

每个入口都导出 [ChatSource 等类型](./types.ts)。把 `source="mock"` 换为稳定的对象引用，例如在模块顶层声明。下面演示如何在 `src/Example.tsx` 中使用项目的 Axios 封装。接口路径和响应是示例约定，服务端可用 C#、Java、Go、PHP、Node.js 等实现。

```tsx
import { axiosGet, axiosPost } from "./services/axios";
import { PeerChat, type ChatEvent, type ChatRoom, type ChatSource } from "./uiComponents/PeerChat";

const source: ChatSource = {
  load(signal) {
    return axiosGet<ChatRoom[]>("/chat/rooms", {}, { signal });
  },
  async send(request, emit, signal) {
    const { file, ...message } = request.message;
    const body = new FormData();
    body.append("request", JSON.stringify({ ...request, message }));
    if (file) body.append("file", file);
    const events = await axiosPost<ChatEvent[]>("/chat/messages", body, { signal });
    events.forEach(emit);
  },
  async action(roomId, action, signal) {
    await axiosPost("/chat/actions", { roomId, action }, { signal });
  },
};

export default function Example() {
  return <PeerChat source={source} userName="小林" onError={console.error} />;
}
```

1. `load` 返回会话数组，每个会话的 `messages` 从旧到新排列。首项是当前会话。客服用一个会话，另传 `order` 显示真实订单。
2. `send` 发送消息，回传事件按 `roomId` 和消息 `id` 合并。回传本人消息时复用 `request.message.id` 并标记 `mine: true`。上传后的文件通过 `attachment` 返回可访问地址。服务端负责身份、权限和附件校验。
3. 流式 AI 回复使用 `request.replyId` 更新占位消息。每次调用 `emit` 传入累计全文，结束后再让 `send` 返回。停止生成和卸载会中止 `signal`，请同步取消网络请求。重新生成和编辑重发时，`replaceFrom` 标明被替换的首条消息。
4. `action` 用于撤回、评价、置顶、新建、重命名和转人工。操作失败时拒绝 Promise。转人工应在接入成功后才返回。手输「转人工」时，`send` 中的 `handoffRequested` 提示后端只记录该消息，转接由 `action` 执行。
5. 实时推送可实现 `subscribe(emit)`，将 WebSocket 或 SSE 事件映射为 `ChatEvent`，并返回取消订阅函数。切换登录用户时更换数据源并使用账号 ID 作为组件的 `key`。
