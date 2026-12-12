export interface PageRangeOptions {
  total: number;
  page: number;
  pageSize: number;
}

export interface PageRange extends PageRangeOptions {
  totalPages: number;
  offset: number;
  start: number;
  end: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

/** 页码从 1 开始。offset 用于切片或接口查询，start 和 end 是展示用的首尾序号。 */
export function getPageRange(options: PageRangeOptions): PageRange {
  const total = Number.isSafeInteger(options.total) && options.total > 0 ? options.total : 0;
  const pageSize = Number.isSafeInteger(options.pageSize) && options.pageSize > 0 ? options.pageSize : 1;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const requested = Number.isSafeInteger(options.page) ? options.page : 1;
  const page = Math.max(1, Math.min(requested, totalPages));
  const offset = (page - 1) * pageSize;
  return {
    total, page, pageSize, totalPages, offset,
    start: total === 0 ? 0 : offset + 1,
    end: Math.min(offset + pageSize, total),
    hasPrevious: page > 1,
    hasNext: page < totalPages,
  };
}
