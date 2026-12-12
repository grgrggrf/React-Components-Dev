# formatCurrency · 金额展示

把金额转换为带千分位和货币符号的文本。传入货币主单位，例如人民币金额以元传入。传入值为分时，先按业务约定换算成元。返回值只用于展示，排序和汇总继续使用原始金额。

```ts
import { formatCurrency } from '../utils';

formatCurrency(1234567.89); // 通常显示为 ¥1,234,567.89
formatCurrency('100', { showSymbol: false }); // '100.00'
formatCurrency(0, { showSymbol: false }); // '0.00'
formatCurrency(null, { fallback: '暂无金额' }); // '暂无金额'
formatCurrency(12345.678, { currency: 'USD', locale: 'en-US', decimals: 2 }); // '$12,345.68'
formatCurrency(1200, { currency: 'JPY', showSymbol: false }); // '1,200'
```

## 参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `value` | 必填 | 数值或能用 `Number` 转换的数字字符串。空白、`null`、`undefined`、`NaN` 和无穷大使用占位符。 |
| `currency` | `'CNY'` | 三字母货币代码，决定符号和默认小数位数。 |
| `locale` | `'zh-CN'` | 格式化地区，决定分隔符、货币符号位置等。 |
| `decimals` | 币种默认精度 | 固定小数位数，传入运行环境支持的非负整数。 |
| `showSymbol` | `true` | 设为 `false` 隐藏符号并保留该币种的精度。 |
| `fallback` | `'—'` | 无效金额的显示文本。 |

## 在表格中使用

```ts
const displayRows = orders.map(order => ({
  ...order,
  amountText: formatCurrency(order.amount),
}));
```

按地区、币种、精度和符号选项复用 `Intl.NumberFormat`，最多缓存 32 组配置。不同运行环境的符号和空格可能略有差异。地区、币种代码格式或小数位配置非法时会抛出 `RangeError`。数字字符串按 JavaScript 的 `number` 精度转换。
