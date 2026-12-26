import { IconGlyph } from "../../shared/icons/IconGlyph";
import { amount, percent, type RevenueReport } from "./model";
import styles from "./revenue.module.css";

function Spark({ values }: { values: (number | null)[] }) {
  const points = values.filter(v => v !== null);
  if (points.length < 2) return null;
  const min = Math.min(...points), span = Math.max(...points) - min;
  const path = values.map((value, i) => value === null ? "" :
    (values[i-1] == null ? "M" : "L") + (i * 76 / (values.length - 1)) + " " + (span ? 24 - 21*(value-min)/span : 14)).join(" ");
  return <svg aria-hidden="true" viewBox="-2 0 80 28" width="80" height="28">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function Metrics({ report }: { report: RevenueReport }) {
  const { summary: row, compare, intervalReference, periods } = report;
  const diff = row.revenue == null || row.previous == null ? null : row.revenue - row.previous;
  const delta = diff == null ? "数据不完整" : diff === 0 ? "与对照期持平" :
    (diff > 0 ? "增加 " : "减少 ") + amount(Math.abs(diff)) + " 万";
  return <div className={styles.metrics} aria-live="polite">
    <div>
      <span><IconGlyph name="bar-chart" size={16} />营业收入</span>
      <strong>{amount(row.revenue)}{row.revenue != null && <small> 万</small>}</strong>
      <small>{intervalReference} {amount(row.previous)}{row.previous != null && " 万"}</small>
      <Spark values={periods.map(p => p.revenue)} />
    </div>
    <div className={row.growth == null ? styles.neutral : row.growth < 0 ? styles.loss : styles.gain}>
      <span><IconGlyph name="trend" size={16} />区间{compare}增长率</span>
      <strong>{percent(row.growth, true)}</strong>
      <small>{row.previous === 0 ? "对比基数为 0" : delta}</small>
      <Spark values={periods.map(p => p.growth)} />
    </div>
    <div className={styles.target}>
      <span><IconGlyph name="pie-chart" size={16} />目标达成率</span>
      <strong>{percent(row.achievement)}</strong>
      <small>目标 {amount(row.target)}{row.target != null && " 万"}</small>
      <i aria-hidden="true"><b style={{ width: Math.min(100, (row.achievement ?? 0) * 100) + "%" }} /></i>
    </div>
  </div>;
}
