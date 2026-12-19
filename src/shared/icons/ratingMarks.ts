/** 评分与图标库共用的 24 × 24 矢量图形，按低分到高分排列。 */
export const ratingFaces = [
  { name: "face-very-sad", label: "很不满意", mouth: "M6 17q6-9 12 0" },
  { name: "face-sad", label: "不满意", mouth: "M7 16q5-5 10 0" },
  { name: "face-neutral", label: "一般", mouth: "M7 15h10" },
  { name: "face-happy", label: "满意", mouth: "M7 14q5 7 10 0" },
  { name: "face-delighted", label: "非常满意", mouth: "M6 13h12q-1 9-8 6-3-1-4-6Z" },
] as const;

export const ratingPaths = {
  star: "m12 1.7 3.1 6.35 7 .99-5.05 4.94 1.19 6.98L12 17.65l-6.24 3.31 1.19-6.98L1.9 9.04l7-.99Z",
  heart: "M12 21S1.5 14.5 1.5 7.9C1.5 1.7 9.1.5 12 5.5c3-5 10.5-3.8 10.5 2.4C22.5 14.5 12 21 12 21Z",
  diamond: "m12 1 11 11-11 11L1 12Z",
  segment: "M3 8h18q2 0 2 2v4q0 2-2 2H3q-2 0-2-2v-4q0-2 2-2Z",
} as const;
