# 日历与日程

调试入口 `/schedule-calendar`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

按浏览器当地日期维护单个时间点日程，周一为每周起点，冲突按日期和开始时间完全相同判断。

```tsx
import { ScheduleCalendar } from "./uiComponents/ScheduleCalendar";

export default function Example() {
  return (
    <ScheduleCalendar
      items={[
        { id: "1", day: "2026-12-19", time: "09:00", title: "项目晨会" },
        { id: "2", day: "2026-12-19", time: "15:00", title: "设计评审" },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface ScheduleCalendarItem {
  id: string;
  day: string;
  time: string;
  title: string;
}
```

- `view` 默认视图，默认 `月`，可选 月、周、日
- `conflict` 禁止同一时刻安排，默认 `true`
- `emptyText` 默认显示「暂无日程，可以添加第一项安排」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
