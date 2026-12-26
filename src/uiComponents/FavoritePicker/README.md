# 收藏夹选择器 FavoritePicker

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

在 `/favorites` 选择「作品详情 · 收藏到」。支持搜索、多选、建夹、私密备注、修改与取消收藏。可独立按需挂载，不依赖收藏按钮或管理页。

```tsx
import { useState } from "react";
import { FavoritePicker } from "./uiComponents/FavoritePicker";
import { createFavoriteMock, useFavoriteLibrary } from "./shared/favorites";

export default function Choose() {
  const [source] = useState(() => createFavoriteMock());
  const library = useFavoriteLibrary(source);
  const [open, setOpen] = useState(false);
  return open ? <FavoritePicker library={library} onClose={() => setOpen(false)}
    work={{ id: "42", name: "海岸来信", type: "视频" }} showWork />
    : <button type="button" onClick={() => setOpen(true)}>选择收藏夹</button>;
}
```

- 必填 `library / work / onClose`。父级在 onClose 时卸载选择器。保存成功先调用 `onSaved(folderIds)` 再关闭，取消收藏成功返回空数组。取消编辑不会写入作品，已建的夹会保留。
- `inline` 默认关闭，使用原生 dialog。开启后在当前位置渲染，可选 `formId` 关联外部提交按钮。置于其他表单之外。`showWork` 控制作品摘要。
- `allowNotes / allowPublic / showCovers` 默认开启，分别控制备注、公开选项和夹封面。`theme / accent / radius / compact` 与管理列表共用约定。
- 示例使用内存 Mock，独立迁移保留本目录和[共享依赖](../Favorites/README.md)。正式接入时替换 FavoriteSource，并由服务端检查权限及私密字段。
