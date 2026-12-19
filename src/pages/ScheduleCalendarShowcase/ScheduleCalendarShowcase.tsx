import { ScheduleCalendar } from "../../uiComponents/ScheduleCalendar";
import { Studio } from "../../components/Studio";
import { localDay } from "../../uiComponents/ScheduleCalendar/dates";
export default function ScheduleCalendarShowcase() {
  return (
    <Studio
      name="ScheduleCalendar"
      title="日历与日程"
      emptyText="暂无日程，可以添加第一项安排"
      items={[
        { id: "1", day: localDay(new Date()), time: "09:00", title: "项目晨会" },
        { id: "2", day: localDay(new Date()), time: "15:00", title: "设计评审" },
      ]}
      defaults={{ view: "月", conflict: true }}
      controls={[
        { key: "view", label: "默认视图", choices: ["月", "周", "日"] },
        { key: "conflict", label: "禁止同一时刻安排" },
      ]}
      render={(props) => <ScheduleCalendar {...props} />}
    />
  );
}
