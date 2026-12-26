import { useState } from "react";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";
interface Rule {
  field: string;
  op: string;
  value: string;
}
interface Group {
  all: boolean;
  rules: Rule[];
}
function rule() {
  return { field: "", op: "包含", value: "" };
}
function group() {
  return { all: true, rules: [rule()] };
}
export interface QueryBuilderItem {
  id: string;
  [key: string]: string | number;
}
export interface QueryBuilderProps extends RecordsProps<QueryBuilderItem> {
  logic?: "并且" | "或者";
  noResults?: string;
  onApply?: (rows: QueryBuilderItem[]) => void;
}
export function QueryBuilder(props: QueryBuilderProps) {
  return <QueryBuilderView key={useRecordScopeKey(props)} {...props} />;
}

function QueryBuilderView(props: QueryBuilderProps) {
  const { logic = "并且", noResults = "没有符合条件的记录", emptyText = "没有可筛选的记录" } = props;
  const [groups, set] = useState([group()]);
  const [plans, save] = useState<Record<string, Group[]>>({});
  const [name, rename] = useState("");
  return (
    <Panel<QueryBuilderItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.id === "string" &&
        Object.values(item).every((v) => typeof v === "string" || typeof v === "number")
      }
    >
      {({ rows }) => {
        const fields = Object.keys(rows[0]);
        function replace(i: number, g: Group) {
          set(groups.map((v, j) => (i === j ? g : v)));
        }
        // 编辑中的空条件和空分组不参与逻辑运算，避免“或者”匹配全部记录。
        const activeGroups = groups
          .map((g) => ({ ...g, rules: g.rules.filter((r) => r.value.trim().length > 0) }))
          .filter((g) => g.rules.length > 0);
        const filtered = rows.filter(
          (row) =>
            !activeGroups.length ||
            activeGroups[logic === "并且" ? "every" : "some"]((g) =>
              g.rules[g.all ? "every" : "some"]((r) => {
                const v = row[r.field || fields[0]];

                if (r.op === "包含") return String(v ?? "").includes(r.value);
                if (r.op === "等于") return String(v) === r.value;
                return r.op === "大于" ? Number(v) > Number(r.value) : Number(v) < Number(r.value);
              }),
            ),
        );
        return (
          <>
            {groups.map((g, i) => (
              <div key={i} className="rc-box rc-stack">
                <div className="rc-row">
                  <strong>条件组 {i + 1}</strong>
                  <button type="button" onClick={() => replace(i, { ...g, all: !g.all })}>
                    {g.all ? "全部满足" : "任一满足"}
                  </button>
                  <button type="button" onClick={() => replace(i, { ...g, rules: [...g.rules, rule()] })}>
                    添加条件
                  </button>
                </div>
                {g.rules.map((r, j) => {
                  function patch(update: Partial<Rule>) {
                    replace(i, { ...g, rules: g.rules.map((v, k) => (j === k ? { ...v, ...update } : v)) });
                  }
                  return (
                    <div className="rc-row" key={j}>
                      <select
                        aria-label="筛选字段"
                        value={r.field || fields[0]}
                        onChange={(e) => patch({ field: e.target.value })}
                      >
                        {fields.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                      <select
                        aria-label="比较方式"
                        value={r.op}
                        onChange={(e) => patch({ op: e.target.value })}
                      >
                        {["包含", "等于", "大于", "小于"].map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                      <input
                        aria-label="条件值"
                        placeholder="条件值"
                        value={r.value}
                        onChange={(e) => patch({ value: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          g.rules.length > 1
                            ? replace(i, { ...g, rules: g.rules.filter((_, k) => j !== k) })
                            : set(groups.length > 1 ? groups.filter((_, k) => k !== i) : [group()])
                        }
                      >
                        移除
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
            <div className="rc-row">
              <button type="button" onClick={() => set([...groups, group()])}>
                添加条件组
              </button>
              <input placeholder="方案名称" value={name} onChange={(e) => rename(e.target.value)} />
              <button
                type="button"
                disabled={!name.trim()}
                onClick={() => save({ ...plans, [name]: groups })}
              >
                保存方案
              </button>
              {Object.entries(plans).map(([k, v]) => (
                <button type="button" key={k} onClick={() => set(v)}>
                  {k}
                </button>
              ))}
              <button type="button" onClick={() => set([group()])}>
                清空筛选
              </button>
              <button type="button" className="rc-primary" onClick={() => props.onApply?.(filtered)}>
                应用 {filtered.length} 条
              </button>
            </div>
            {!filtered.length ? (
              noResults
            ) : (
              <div className="rc-scroll">
                <table>
                  <thead>
                    <tr>
                      {fields.map((f) => (
                        <th key={f}>{f}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r) => (
                      <tr key={r.id}>
                        {fields.map((f) => (
                          <td key={f}>{r[f]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        );
      }}
    </Panel>
  );
}
