import type { ResponsiveSkeletonProps } from "../../uiComponents/ResponsiveSkeleton";

export type SkeletonSettings = Required<Pick<ResponsiveSkeletonProps,
  "variant" | "rows" | "count" | "lastLineWidth" | "active" | "round" | "gap" | "rowGap"
>>;

export function buildSkeletonCode(settings: SkeletonSettings, layout: NonNullable<ResponsiveSkeletonProps["layout"]>, loading: boolean) {
  const props = { ...settings, ...(settings.variant === "custom" ? { layout } : {}) };
  return [
    'import { useState } from "react";',
    'import { ResponsiveSkeleton } from "./uiComponents/ResponsiveSkeleton";',
    'import type { ResponsiveSkeletonProps } from "./uiComponents/ResponsiveSkeleton";',
    "",
    `const settings: ResponsiveSkeletonProps = ${JSON.stringify(props, null, 2)};`,
    "",
    "export default function SkeletonExample() {",
    `  const [loading, setLoading] = useState(${loading});`,
    "  return (",
    '    <section style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>',
    '      <button type="button" onClick={() => setLoading(value => !value)} style={{ marginBottom: 16 }}>',
    '        {loading ? "查看加载完成" : "返回骨架屏"}',
    "      </button>",
    "      <ResponsiveSkeleton {...settings} loading={loading}>",
    '        <article><h2>内容已加载</h2><p>这里是加载完成后的示例内容。</p></article>',
    "      </ResponsiveSkeleton>",
    "    </section>",
    "  );",
    "}",
  ].join("\n");
}
