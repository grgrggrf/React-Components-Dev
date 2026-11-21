# ProgressBar 进度条

在工作台「加载与反馈 → 进度条」选择模式、调整参数，点击「复制组件」可得到含导入、状态和事件处理的 TSX 示例。示例默认放在项目的 `src` 目录。

| 模式 | 接入方式 |
| --- | --- |
| `simulated` 模拟进度 | 用 `rate` 设置每秒增加的百分点，或传入 `schedule` 逐秒分配。通过 `status` 接入业务任务结果。 |
| `seek` 滑动进度 | 用 `value` 和 `onChange` 控制位置，或用 `defaultValue` 设置初值。用 `step` 改变步长，`formatValue` 可显示播放时间。 |
| `measured` 真实进度 | 将上传或下载回调的已传输量传给 `value`，总量传给 `total`。两者使用同一单位，`unit` 控制显示后缀。总量未知时传 `total={0}`。 |
| `buffer` 缓冲进度 | 在滑动进度的基础上传入 `buffered` 表示已缓冲到的位置，单位与 `value` 一致。 |
| `indeterminate` 不定进度 | 总量未知时显示活动轨道，任务结束时传 `status="success"`。遵循系统的减少动态效果设置。 |
| `stages` 分阶段 | `stages` 是顺序排列的阶段名称，`value` 是已完成的阶段数，从 0 开始。 |

六种模式都支持 `label`、`color`、`trackColor`、`thickness`。模拟和真实进度支持 `shape="line"` 或 `shape="circle"`。

## 将模拟进度接到任务

```tsx
import { useState } from "react";
import { ProgressBar, type ProgressTaskStatus } from "./uiComponents";

export function ExportReport({ startExport }: { startExport: () => Promise<void> }) {
  const [status, setStatus] = useState<ProgressTaskStatus>("idle");
  const [runId, setRunId] = useState(0);

  async function handleExport() {
    setRunId(id => id + 1);
    setStatus("running");
    try {
      await startExport();
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section>
      <ProgressBar mode="simulated" label="报表导出" schedule={[5, 20, 25, 25, 25]}
        cap={99} status={status} runId={runId} />
      <button disabled={status === "running"} onClick={handleExport}>导出报表</button>
    </section>
  );
}
```

`schedule` 接受前 15 项，每项是该秒新增的百分点。累计分配最多 100%。例如上面的任务前两秒依次显示 5%、25%。计划用完或达到 `cap`（默认 99%）时停止计时，业务提前成功也会立即显示 100%。传 `paused` 可暂停，传 `running` 可继续，传 `error` 会停在失败位置。每次重新执行任务时更新 `runId`。通过 `onSimulationTick(elapsed, percent, waiting)` 可读取已推进的秒数、当前百分比及是否等待结果。

工作台逐秒列表中的「显示滚动条」控制滚动条外观，两种状态都支持上下滚动。这个选项只用于配置面板。
