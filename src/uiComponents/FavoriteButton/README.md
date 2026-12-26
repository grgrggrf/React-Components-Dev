# 收藏按钮 FavoriteButton

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

在 `/favorites` 选择「作品详情 · 收藏到」。按钮可单独使用，默认点击收藏至默认夹，再次点击会取消全部归属及备注，可撤销。需要确认或整理时传 `onChoose`，已收藏时改为打开业务方自己的管理界面。

```tsx
import { useState } from "react";
import { FavoriteButton } from "./uiComponents/FavoriteButton";
import { createFavoriteMock, useFavoriteLibrary } from "./shared/favorites";

export default function Action() {
  const [source] = useState(() => createFavoriteMock());
  const library = useFavoriteLibrary(source);
  return <FavoriteButton library={library} icon="heart"
    work={{ id: "42", name: "海岸来信", type: "视频", count: 328 }} />;
}
```

- `library` 和 `work` 必填。人数为 work.count 加本人的收藏状态，未提供基数时不显示。失效作品不可新增。
- `icon` 支持 star、heart、bookmark。默认 star，`showCount` 默认开启。可传 `accent / theme / radius`。
- `onChoose` 提供选择入口，`quick={false}` 配合它让首次点击先选夹。用 `expanded` 同步展开状态。配合内嵌选择器时将相同的 useId 值传给 `pickerForm` 和选择器的 `formId`，使快捷收藏提交当前勾选及备注。
- 仅游客传 `onLogin`，拦截操作转交登录。游客应使用空数据，登录后再挂载账号数据源。
- 保留本目录、共享收藏逻辑与图形文件 `shared/icons/ratingMarks.ts`，无需引入其他业务组件。详见[独立迁移、Mock 和 HTTP 接入](../Favorites/README.md)。
