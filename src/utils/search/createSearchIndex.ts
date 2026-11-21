import { pinyin } from 'pinyin-pro';

export interface SearchIndexOptions<T> {
  /** 显示名称，例如商品名、菜单标题。 */
  getText: (item: T) => string;
  /** 英文名、中文别名或其他可搜索字段，每个值独立匹配。 */
  getAliases?: (item: T) => readonly string[];
}

export interface SearchIndex<T> {
  /** 默认返回前 10 条，空关键词按原顺序返回，Infinity 返回全部匹配。 */
  search: (keyword: string, limit?: number) => T[];
}

interface IndexedItem<T> {
  item: T;
  text: string;
  aliases: string[];
  terms: string[];
  pinyinTerms: string[];
}

/** 统一全半角、大小写和空白；ü 与键盘输入 v 使用同一个搜索键。 */
function normalize(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/gu, '').replace(/ü/g, 'v');
}

/** 数字越小越靠前，-1 表示无匹配。 */
function getMatchRank<T>(entry: IndexedItem<T>, query: string): number {
  if (entry.text === query) return 0;
  if (entry.aliases.includes(query)) return 1;
  if (entry.terms.some(term => term.startsWith(query))) return 2;
  if (entry.terms.some(term => term.includes(query))) return 3;
  if (entry.pinyinTerms.includes(query)) return 4;
  if (entry.pinyinTerms.some(term => term.includes(query))) return 5;
  return -1;
}

/**
 * 为任意数据生成名称、别名、全拼和首字母索引。
 *
 * 数据加载或变化时调用一次。查询只匹配已生成的字符串，每条记录最多返回一次。
 * 返回原对象引用，数据的名称或别名改变后需重建索引。
 *
 * @example
 * const index = createSearchIndex([{ name: '西瓜', aliases: ['watermelon'] }], {
 *   getText: item => item.name,
 *   getAliases: item => item.aliases,
 * });
 * index.search('XG'); // [{ name: '西瓜', aliases: ['watermelon'] }]
 */
export function createSearchIndex<T>(
  items: readonly T[],
  options: SearchIndexOptions<T>,
): SearchIndex<T> {
  const entries: IndexedItem<T>[] = items.map(item => {
    const text = normalize(options.getText(item));
    const aliases = [...new Set((options.getAliases?.(item) ?? []).map(normalize).filter(Boolean))];
    const terms = [...new Set([text, ...aliases].filter(Boolean))];
    const pinyinTerms = new Set<string>();

    for (const term of terms) {
      if (!/\p{Script=Han}/u.test(term)) continue;
      // 一次转换同时生成全拼与首字母；英文和数字逐字符保留。
      const syllables = pinyin(term, {
        toneType: 'none',
        type: 'array',
        nonZh: 'spaced',
        v: true,
      });
      pinyinTerms.add(normalize(syllables.join('')));
      pinyinTerms.add(normalize(syllables.map(syllable => syllable.charAt(0)).join('')));
    }

    return { item, text, aliases, terms, pinyinTerms: [...pinyinTerms] };
  });

  return {
    search(keyword, limit = 10) {
      if (limit !== Infinity && (!Number.isInteger(limit) || limit < 0)) {
        throw new RangeError('limit 必须是非负整数或 Infinity');
      }
      if (limit === 0) return [];

      const query = normalize(keyword);
      if (!query) {
        const selected = limit < entries.length ? entries.slice(0, limit) : entries;
        return selected.map(entry => entry.item);
      }

      // 按固定优先级分组，省去全量排序，每组最多保留 limit 条。
      const buckets: T[][] = Array.from({ length: 6 }, () => []);
      for (const entry of entries) {
        const rank = getMatchRank(entry, query);
        if (rank >= 0 && buckets[rank].length < limit) {
          buckets[rank].push(entry.item);
        }
      }
      const matches = buckets.flat();
      if (matches.length > limit) matches.length = limit;
      return matches;
    },
  };
}
