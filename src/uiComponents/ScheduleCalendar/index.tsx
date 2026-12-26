import { createRecordId } from "../../shared/records/createRecordId";
import { useState } from "react";
import { localDay, calendarDays, shiftDay } from "./dates";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface ScheduleCalendarItem {
  id: string;
  day: string;
  time: string;
  title: string;
}
export interface ScheduleCalendarProps extends EditableProps<ScheduleCalendarItem> {
  view?: "月" | "周" | "日";
  conflict?: boolean;
}
export function ScheduleCalendar(props: ScheduleCalendarProps) {
  return <ScheduleCalendarView key={useRecordScopeKey(props)} {...props} />;
}

function ScheduleCalendarView(props: ScheduleCalendarProps) {
  const { view = "月", conflict = true, emptyText = "暂无日程，可以添加第一项安排" } = props;
  const [day, pick] = useState(() => localDay(new Date()));
  const [mode, setMode] = useState({ preset: view, active: String(view) });
  const [edit, select] = useState("");
  const [time, setTime] = useState("10:00");
  const [title, input] = useState("");
  const current = mode.preset === view ? mode.active : view;
  const dates = calendarDays(day, current);
  function clear() {
    select("");
    input("");
  }
  function choose(d: string) {
    pick(d);
    clear();
  }
  return (
    <Panel<ScheduleCalendarItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.title === "string" && /^\d{4}-\d\d-\d\d$/.test(item.day) && /^\d\d:\d\d$/.test(item.time)
      }
      allowEmpty
    >
      {({ rows, commit }) => {
        const list = rows.filter((r) => r.day === day).sort((a, b) => a.time.localeCompare(b.time));
        const blocked = conflict && list.some((r) => r.time === time && r.id !== edit);
        return (
          <>
            <div className="rc-row">
              {["月", "周", "日"].map((m) => (
                <button
                  type="button"
                  key={m}
                  aria-pressed={m === current}
                  onClick={() => setMode({ preset: view, active: m })}
                >
                  {m}
                </button>
              ))}
              <button type="button" onClick={() => choose(shiftDay(day, current, -1))}>
                上{current}
              </button>
              <button type="button" onClick={() => choose(localDay(new Date()))}>
                今天
              </button>
              <button type="button" onClick={() => choose(shiftDay(day, current, 1))}>
                下{current}
              </button>
              <input
                type="date"
                aria-label="选定日期"
                value={day}
                onChange={(e) => {
                  if (e.target.value) choose(e.target.value);
                }}
              />
            </div>
            {current !== "日" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7,minmax(0,1fr))",
                  gap: 3,
                  textAlign: "center",
                }}
              >
                {[..."一二三四五六日"].map((v) => (
                  <small key={v}>{v}</small>
                ))}
                {dates.map((d) => (
                  <button
                    type="button"
                    key={d}
                    aria-label={d}
                    aria-pressed={d === day}
                    style={{
                      padding: "3px 0",
                      opacity: current === "月" && d.slice(0, 7) !== day.slice(0, 7) ? 0.5 : 1,
                    }}
                    onClick={() => choose(d)}
                  >
                    {Number(d.slice(-2))}
                    <span
                      style={{
                        display: "block",
                        height: 5,
                        width: 5,
                        borderRadius: "50%",
                        margin: "auto",
                        background: rows.some((r) => r.day === d)
                          ? "var(--rc-accent,#087775)"
                          : "transparent",
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
            <h3>
              {day} · {list.length} 项安排
            </h3>
            {!list.length && !!rows.length && "当天没有安排"}
            {list.map((r) => (
              <div key={r.id} className="rc-row rc-box">
                <strong>{r.time}</strong>
                {r.title}
                <button
                  type="button"
                  onClick={() => {
                    input(r.title);
                    setTime(r.time);
                    select(r.id);
                  }}
                >
                  修改
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commit(
                      rows.filter((v) => v !== r),
                      clear,
                    )
                  }
                >
                  删除
                </button>
              </div>
            ))}
            <div className="rc-row">
              <input
                type="time"
                aria-label="开始时间"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
              <input placeholder="日程名称" value={title} onChange={(e) => input(e.target.value)} />
              <button
                type="button"
                className="rc-primary"
                disabled={blocked || !title.trim() || !time}
                onClick={() => {
                  const next = { id: edit || createRecordId(), day, time, title: title.trim() };
                  commit(edit ? rows.map((r) => (r.id === edit ? next : r)) : [...rows, next], clear);
                }}
              >
                {edit ? "保存修改" : "新增日程"}
              </button>
              {edit && (
                <button type="button" onClick={clear}>
                  取消
                </button>
              )}
              {blocked && <span role="alert">该时间已有日程</span>}
            </div>
          </>
        );
      }}
    </Panel>
  );
}
