import type { EpisodeMedia, EpisodeSource } from "../../uiComponents/EpisodeDirectory";

const chapterNames = [
  "码头的来信",
  "退潮之后",
  "沿堤而行",
  "雾里的灯塔",
  "旧邮局",
  "最后一班渡船",
  "越过防波堤",
  "海岛电台",
];

/** 示例数据也按请求区间生成。接项目 API 时替换 loadRange 即可。 */
export function createEpisodeSource(
  media: EpisodeMedia,
  total: number,
  badgesByNumber: Record<number, string>,
): EpisodeSource {
  return {
    key: JSON.stringify(["coast-letters", media, total, badgesByNumber]),
    total,
    async loadRange({ offset, limit, order, signal }) {
      signal.throwIfAborted();
      return Array.from({ length: limit }, (_, index) => {
        const number = order === "asc" ? offset + index + 1 : total - offset - index;
        const locked = number !== total && (number === 11 || number === total - 1) && number > 1;
        const badge =
          badgesByNumber[number] ??
          (locked ? "locked" : number === total ? "new" : number === 1 ? "free" : undefined);
        return {
          id: media + "-" + number,
          title: chapterNames[(number - 1) % chapterNames.length],
          locked,
          badge,
        };
      });
    },
  };
}
