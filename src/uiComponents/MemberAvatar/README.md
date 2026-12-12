# 头像

从 `uiComponents/MemberAvatar` 导入 `MemberAvatar`、`MemberAvatarGroup` 和对应的 TypeScript 类型。展示与编辑均可独立使用。依赖 React、Ant Design、`@ant-design/icons`、CSS Modules、项目的 `utils/clampFinite` 与 `utils/clamp`，以及 `presets.ts` 引用的共享 WebP 资源。工作台在 `/avatar`，复制出的示例从 `./uiComponents/MemberAvatar` 导入。

```tsx
import { MemberAvatar, MemberAvatarGroup } from "./uiComponents/MemberAvatar";

const lin = { userId: "lin", name: "林栀", src: "/avatars/lin.webp" };

export default function Members() {
  return <>
    <MemberAvatar {...lin} status="offline" size={60} showStatus />
    <MemberAvatarGroup members={[lin, { userId: "chen", name: "陈言" }]} maxVisible={1} />
  </>;
}
```

| 参数 | 行为 |
| --- | --- |
| `source`、`src`、`initials`、`icon` | 显示图片、姓名缩写或自定义 React 图标。缺少个人图片时，按账号 ID 从网站池选取稳定头像。图片加载失败后回退至姓名缩写，空姓名使用图标。 |
| `presets`、`poolLimit` | 网站资源数组，每项包含稳定的 `id` 和 `src`。默认池含 8 张；上限按实际数组长度截取。传空数组可关闭网站头像池。 |
| `shape`、`size`、`background`、`color` | 圆形、圆角方形或方形，尺寸单位 px。背景和文字或图标可独立配色。 |
| `status`、`showStatus` | 在线、忙碌、隐身使用彩色，离线使用灰度。标记控制状态点和对应文字。对其他用户展示隐身账号时，由业务层传入允许公开的状态。 |
| `editable`、`hintLayout`、`hintText`、`hintFontSize`、`hintTransparency` | 默认只读。启用编辑并传入保存回调后，默认为头像右侧提示、12 px。内置提示支持 10–32 px，遮罩透明度为 0–100%，默认 50%。 |
| `allowCamera`、`allowCrop`、`maxUploadMB` | 默认允许拍照和裁剪。JPG、PNG、WebP 单张默认 5 MB，按 1024² 字节换算；传 `null` 关闭客户端大小限制。裁剪结果为 256×256 PNG。 |
| `rules`、`review` | 默认请求审核血腥暴力与色情内容，可另选站点限制的政治内容。由业务层传入待审状态及本人可见的预览，或驳回原因。 |
| `MemberAvatarGroup` | 接收成员数组、`maxVisible`、`size` 与 `layout="stack" 或 "row"`。点击 +N 查看其余成员姓名。 |

## 对接业务接口

- 为 `onSubmit(file, { userId, rules })` 提供异步回调，上传最终选定的文件。提交成功后更新 `review` 为 `{ status: "pending", preview }`。保留当前公开的 `src`；审核通过后再使用服务端返回的新地址，并清除 `review`。驳回时传入 `{ status: "rejected", reason }`。回调抛错时编辑器保留草稿，可以重试。
- `onSelectPreset(preset, userId)` 单独保存网站预设的 ID，保存成功后更新 `src`。后端根据已认证账号、允许的预设 ID、上传大小和站点规则作最终判断。审批与待审文件访问权限由后端控制。
- 工作台与复制示例提供本地模拟审核，标签由演示者选择，刷新后恢复示例数据。生产页面可直接绑定自己的回调，将审批操作留在管理端。摄像头需要安全上下文及浏览器授权；设备受限时可尝试系统拍照或自定义上传。
