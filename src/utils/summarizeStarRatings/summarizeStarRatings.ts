/** 按一星至五星的有效票数，汇总人数和保留一位小数的十分制均分。 */
export function summarizeStarRatings(counts: readonly number[]): { score: number | null; count: number } {
  if (counts.length !== 5) throw new RangeError('请按一星到五星的顺序提供五档票数');

  let count = 0;
  let totalStars = 0;
  for (let index = 0; index < counts.length; index++) {
    const votes = counts[index];
    if (!Number.isSafeInteger(votes) || votes < 0) {
      throw new RangeError(`${index + 1} 星的票数必须是非负安全整数`);
    }
    count += votes;
    totalStars += (index + 1) * votes;
  }
  if (count === 0) return { score: null, count: 0 };

  // 每颗星等于 2 分，以 0.1 分为单位做最后一次舍入。
  const totalTenths = totalStars * 20;
  if (!Number.isSafeInteger(totalTenths)) throw new RangeError('累计分值超出安全整数范围');
  const remainder = totalTenths % count;
  const wholeTenths = (totalTenths - remainder) / count;
  const roundedTenths = remainder * 2 >= count ? wholeTenths + 1 : wholeTenths;
  return { score: roundedTenths / 10, count };
}
