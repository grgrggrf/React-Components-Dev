# 二次确认弹窗 ConfirmDialog

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

在工作台的「加载与反馈 → 二次确认弹窗」打开 `/confirm-dialog`。公共组件只管理确认条件、弹窗和提交状态。选择哪些商品、谁能退款、怎样保存修改都由业务层决定。现有收藏、工作台等页面的专用确认行为保持原样。

## 直接使用

```tsx
import { useState } from "react";
import { ConfirmDialog, type ConfirmHandler } from "./uiComponents/ConfirmDialog";

export function Publish({ publish, check }: { publish: ConfirmHandler; check: ConfirmHandler }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)}>发布视频</button>
    <ConfirmDialog
      open={open}
      title="确认发布这条视频？"
      description="发布后所有人都可以观看、评论和分享。"
      confirmText="确认发布"
      cancelText="继续编辑"
      gate={{ type: "check", label: "我已核对可见范围" }}
      onConfirm={publish}
      onCheck={check}
      onCancel={() => setOpen(false)}
      onSuccess={() => setOpen(false)}
    >
      <strong>山间列车的清晨 · 04:26</strong>
    </ConfirmDialog>
  </>;
}
```

- 保留本目录、[请求上下文](../../shared/network/context.ts)、[操作编号](../../shared/records/createRecordId.ts)、[请求执行器](../../utils/network/request.ts)和[延时工具](../../utils/delay/delay.ts)。沿用项目的 React、React DOM、Ant Design 6、@ant-design/icons、es-toolkit、TypeScript 和 CSS Modules。默认请求上下文可独立使用，无需网络模拟 Provider。
- 复制的完整场景还用到 [shared/icons](../../shared/icons) 的图标目录和资源。示例按文件位于 `src` 根目录生成，改位置时调整相对路径。公共弹窗自身可直接传入任意 React 图标，不依赖图标库调试页、路由、收藏功能或其他 UI 组件。
- 实际弹窗通过 Ant Design 管理焦点、Esc 和遮罩。宿主通过 `open` 控制开关，成功与取消时负责关闭。需要焦点回到触发按钮时保持组件挂载并更新 `open`。内嵌的 `inline` 模式只在当前容器展示，不拦截整个页面的键盘操作。

## 调试、复制与收藏

[调试页](../../pages/ConfirmDialogShowcase/ConfirmDialogShowcase.tsx)把业务明细作为插槽传入。[预设](../../pages/ConfirmDialogShowcase/scenes.ts)按场景隔离。编辑后的文字、图标、颜色、位置和确认条件可复制，或收藏为多份方案。故障开关、临时选择和本次填写的理由不保存。

1. 在预览中双击文字、标题图标、内容图标或关闭图标。按钮文字和图标可一次编辑。Enter 应用，Shift + Enter 换行，Esc 取消。手持设备可选「点选编辑」，键盘也可从下拉列表选择目标。重置本场景只恢复当前预设。
2. 预览中可编辑按钮的鼠标单击会等待 450 毫秒，以区分双击。「实际弹出」和复制后的按钮直接执行。勾选数量、进度和退款总额来自数据。文案中的 `{数量}` 会根据选择替换。
3. 在「模拟」选择首次请求结果和处理时间。点击「实际弹出」可用真实模态框体验同一配置。重新打开开始新一轮模拟。
4. 「复制组件」生成[场景示例](../../pages/ConfirmDialogShowcase/Example.tsx)和当前配置。复制代码里的 submit 和 check 仅以本地操作编号模拟成功，接入线上服务前请替换这两个函数。

| 场景 | 示例交互 |
| --- | --- |
| 发布视频、取消收藏、登录同步 | 核对视频可见范围、单份收藏和合并去重预览。取消收藏可在示例中撤销 |
| 批量下架、订单退款、退出登录 | 选择具体目标，无选择时禁用确认。活动锁定商品不可选，退款按整数分相加 |
| 成员授权、版本冲突 | 修改期限需重新勾选。覆盖云端必须单独同意，保留两份无需覆盖 |
| 审批退回、永久删除 | 快捷理由与字数下限，指定文字忽略首尾空格 |
| 中断上传、离开页面、清空历史 | 保留或丢弃进度、额外操作、手机底部时间范围 |

## 参数与组合

完整列表见[组件开发指南](../../../docs/ui-components/index.html#ConfirmDialog)和[接口定义](./model.ts)。

| 参数 | 使用方式 |
| --- | --- |
| `title / description / icon / closeIcon / children` | 标题、说明、主图标、关闭图标与业务插槽。主图标传 null 隐藏 |
| `confirmText / cancelText / submittingText / retryText / failureTitle` | 支持文本、图标与自定义节点。失败标题保留服务端的业务提示 |
| `extraAction` | 第三个独立操作，例如放弃修改。它不经过确认条件，涉及写入时应另行校验并防重 |
| `gate` | none 直接确认，check 要求勾选，phrase 匹配 phrase，reason 要求 minimum 个字并可提供 suggestions，wait 等待 seconds 秒后手动确认 |
| `scopeKey / disabled` | 目标或授权期限改变时更新 scopeKey，重置确认输入。业务校验额外通过 disabled 禁用写入 |
| `layout / primaryFirst / width / radius / roundIcon` | center 居中，sheet 底部堆叠，底部确认按钮优先。宽度限制为 280–960，圆角 0–40，窄屏受可用宽度限制 |
| `theme / accent` | auto 继承宿主 color-scheme，也可固定 light 或 dark。主题色使用六位十六进制 |
| `showClose / mask / maskClosable` | 默认显示关闭按钮和遮罩，点击遮罩默认不关闭。提交和核对期间锁定关闭入口 |
| `timeoutMs / onPhaseChange` | 单次等待默认 10000 毫秒。可监听提交、待核对、核对中、明确失败和成功 |

## 数据接入与安全边界

通过项目 Axios 实例实现两个 `ConfirmHandler`。回调接收 `{ operationId: string, reason?: string, signal: AbortSignal }`。将 signal 交给请求配置，只把操作编号、可选理由和业务对象标识发给服务器。复制示例另传 `selection`，包括场景、选中项 ID、是否覆盖和预估金额。权限、金额、锁定项、资源版本和确认对象始终在服务端复查。前端禁用和倒计时只减少误操作。

| 结果 | 弹窗行为 |
| --- | --- |
| `{ status: "success" }` | 执行一次 onSuccess，父级刷新数据并关闭 |
| `{ status: "failed", message: "操作未执行" }` | 仅用于明确未执行的操作。保留输入，允许再次提交，下一次生成新编号 |
| `{ status: "unknown" }` | 不发起第二次写入。核对时向 onCheck 传原编号，重复查询不会更换编号 |

业务服务按用户与操作编号做幂等处理。未收到响应、查不到记录但仍可能处理中、异常回执均应按 unknown 处理。查询服务本身失败也应返回 unknown 或抛错。仅展示可公开的业务提示。不要把异常堆栈或后端原始报错放入 message。

重要写操作应提供 onCheck，并在发送前由业务层保存待核对编号，以便刷新或离开后恢复。未提供 onCheck 时，弹窗允许稍后核对，onCancel 会收到未决操作，由调用方保存并限制再次提交。组件卸载会取消本地等待，无法撤销已经生效的远端操作。可在[模拟源](../../pages/ConfirmDialogShowcase/mock.ts)对照超时已执行与未执行两种情况。
