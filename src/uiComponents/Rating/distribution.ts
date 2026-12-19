/** 仅用于已提交的正分。半分向下归档，0.5 分并入最低档。 */
export function starIndex(score: number) {
  return Math.max(1, Math.floor(score)) - 1;
}

export function validStarCounts(counts: readonly number[], total: number) {
  if (!Array.isArray(counts) || counts.length !== 5) return false;
  let sum = 0;
  for (const votes of counts) {
    if (!Number.isSafeInteger(votes) || votes < 0) return false;
    sum += votes;
  }
  return Number.isSafeInteger(sum) && sum === total;
}
