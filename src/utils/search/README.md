# 搜索算法

`createSearchIndex` 使用 pinyin-pro 为名称和别名预生成全拼、首字母索引，适用于搜索建议、菜单筛选和本地列表搜索。支持 TypeScript 泛型，查询结果保留原始数据类型和对象引用。

## 基本使用

```ts
import { createSearchIndex } from '../utils';

const fruits = [
  { id: 1, name: '西瓜', aliases: ['watermelon'] },
  { id: 2, name: '无籽西瓜', aliases: ['seedless watermelon'] },
  { id: 3, name: '苹果', aliases: ['apple'] },
];

// 在数据加载或变化时创建，后续查询复用这个对象。
const index = createSearchIndex(fruits, {
  getText: item => item.name,
  getAliases: item => item.aliases,
});

index.search('xg');         // 西瓜、无籽西瓜
index.search('XG');         // 西瓜、无籽西瓜
index.search('xigua');      // 西瓜、无籽西瓜
index.search('watermelon'); // 西瓜、无籽西瓜
index.search('西瓜', 1);    // 西瓜
index.search('', Infinity); // 所有记录，保持输入顺序
```

`getText` 接收记录并返回显示名称。可选的 `getAliases` 返回其他搜索名称，例如英文名、中文别名或编号。英文与中文的对应关系由业务数据提供，名称和别名中的中文都会生成拼音索引。

## 参数与结果

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `items` | 必填 | 只读数据数组，支持对象或字符串 |
| `options.getText` | 必填 | 提取显示名称 |
| `options.getAliases` | 无 | 提取别名数组，各字段独立匹配 |
| `index.search(keyword, limit)` 的 `keyword` | 必填 | 搜索关键词 |
| `limit` | `10` | 非负整数，`0` 返回空数组，`Infinity` 返回全部匹配，其他数值抛出 `RangeError` |

返回 `T[]`。无结果返回空数组，空关键词按原顺序返回前 `limit` 条。同一条输入记录命中多个字段时只返回一次，各条输入记录按输入位置独立保留。

名称、别名和输入统一处理全半角、大小写、空白以及 `ü` / `v`。例如 `ＸＧ`、`XG`、`xg` 等价，`xi gua` 与 `xigua` 等价。名称与别名采用连续子串匹配，全拼和首字母也采用连续子串匹配。中文与拼音混输、拼写容错和多关键词条件查询可在业务需要时扩展。

匹配优先级从高到低为名称完全匹配、别名完全匹配、名称或别名前缀匹配、名称或别名包含匹配、全拼或首字母完全匹配、全拼或首字母包含匹配。同级保留输入顺序，数量限制在优先级处理后生效。

多音字采用 pinyin-pro 根据词组选择的读音。特殊名称、其他读音和简繁体写法可以通过别名补充。

## 接入 SearchInput

```tsx
import { useMemo, useState } from 'react';
import { SearchInput } from '../uiComponents';
import { createSearchIndex } from '../utils';

type Fruit = { id: number; name: string; aliases?: string[] };

export function FruitSearch({ fruits }: { fruits: readonly Fruit[] }) {
  const [keyword, setKeyword] = useState('');
  const index = useMemo(() => createSearchIndex(fruits, {
    getText: item => item.name,
    getAliases: item => item.aliases ?? [],
  }), [fruits]);
  const suggestions = index.search(keyword).map(item => ({
    value: item.name,
    description: item.aliases?.join(' · '),
  }));

  return (
    <SearchInput
      variant="suggest"
      value={keyword}
      onChange={setKeyword}
      suggestions={suggestions}
      filterSuggestions={false}
      placeholder="输入 xg、xigua 或 watermelon"
    />
  );
}
```

设置 `filterSuggestions={false}` 让组件直接显示索引返回的候选。组件默认的显示文字筛选会过滤掉 `xg` 对应的“西瓜”。传给 SearchInput 的 `value` 应保持唯一。

React 中应使用新的数据数组触发 `useMemo` 重建。索引保存名称与别名的快照，同时返回原始记录引用，修改记录的可搜索内容后需要重新调用 `createSearchIndex`。

## 性能与验证

拼音转换集中在建索引阶段，英文和数字字段直接建立文本索引。每次查询只归一化一次关键词，随后扫描缓存的字符串。固定六级分组省去全量排序，每组最多保留 `limit` 条候选。

查询成本取决于记录数、别名数和字段长度。此实现适合前端已加载的数据集，应结合实际数据量测量延迟。索引随对象释放，无定时器或事件监听需要清理。

项目 `/search` 页面提供拼音与别名建议示例，支持输入、选择建议、回车搜索和实时预览代码复制。

拼音转换参数见官方文档。[pinyin-pro](https://pinyin-pro.cn/use/pinyin.html)
