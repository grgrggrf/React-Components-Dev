import { RequestError } from "../../utils/network/request.ts";
import { summarizeStarRatings } from "../../utils/summarizeStarRatings/summarizeStarRatings.ts";
import { starIndex, validStarCounts } from "./distribution.ts";

export interface RatingSnapshot {
  average: number; // 十分制
  ratingCount: number;
  /** 五分制按 1 至 5 分排列。未返回时只展示原有汇总。 */
  starCounts?: readonly number[];
  mine: number;
  lastRequestId?: string;
}
export interface RatingSource {
  load(signal: AbortSignal): Promise<RatingSnapshot>;
  publish(command: { score: number; requestId: string }, signal: AbortSignal): Promise<RatingSnapshot>;
}

export function validateRating(snapshot: RatingSnapshot, max: number) {
  if (
    !snapshot ||
    !Number.isFinite(snapshot.average) ||
    snapshot.average < 0 ||
    snapshot.average > 10 ||
    !Number.isSafeInteger(snapshot.ratingCount) ||
    snapshot.ratingCount < 0 ||
    !Number.isFinite(snapshot.mine) ||
    snapshot.mine < 0 ||
    snapshot.mine > max ||
    (snapshot.starCounts !== undefined && (
      max !== 5 ||
      !validStarCounts(snapshot.starCounts, snapshot.ratingCount) ||
      (snapshot.mine > 0 && !snapshot.starCounts[starIndex(snapshot.mine)])
    )) ||
    (snapshot.lastRequestId !== undefined && typeof snapshot.lastRequestId !== "string")
  )
    throw new RequestError("invalid");
  return snapshot;
}

// 示例票均为整数。均分保留原始精度，只有展示时才舍入。
function initialRating(empty: boolean, counts?: readonly number[]): RatingSnapshot {
  if (!counts) return { average: empty ? 0 : 8.5, ratingCount: empty ? 0 : 5619, mine: 0 };
  const starCounts = empty ? [0, 0, 0, 0, 0] : [...counts];
  const { count } = summarizeStarRatings(starCounts);
  const sum = starCounts.reduce((total, votes, index) => total + votes * (index + 1), 0);
  return { average: count ? (sum * 2) / count : 0, ratingCount: count, mine: 0, starCounts };
}

// 始终从其他人的票数计算，改分或重试不会重复计票。
export function createRatingMock(max = 5, empty = false, counts?: readonly number[]): RatingSource {
  const initial = initialRating(empty, max === 5 ? counts : undefined);
  let state = initial;
  const receipts = new Set<string>();
  return {
    async load(signal) {
      signal.throwIfAborted();
      return { ...state };
    },
    async publish({ score, requestId }, signal) {
      signal.throwIfAborted();
      if (receipts.has(requestId)) return { ...state };
      if (!requestId || !Number.isFinite(score) || score <= 0 || score > max) throw new RequestError(400);
      receipts.add(requestId);
      state = {
        ...(initial.starCounts && {
          starCounts: initial.starCounts.map((votes, index) => votes + (index === starIndex(score) ? 1 : 0)),
        }),
        average: (initial.average * initial.ratingCount + (score * 10) / max) / (initial.ratingCount + 1),
        ratingCount: initial.ratingCount + 1,
        mine: score,
        lastRequestId: requestId,
      };
      return { ...state };
    },
  };
}
