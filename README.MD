## 项目前端使用技术栈模板

```json
{
  "@hookform/resolvers": "^7.0.22",
  "@tailwindcss/vite": "^4.3.5",
  "@tanstack/react-query": "^5.108.9",
  "antd": "^6.7.4",
  "axios": "^1.22.0",
  "react": "^19.3.1",
  "react-dom": "^19.3.1",
  "react-hook-form": "^7.94.0",
  "react-router": "^8.5.5",
  "tailwindcss": "^4.3.5",
  "zod": "^4.6.7",
  "zustand": "^5.1.0"
}
```

## 使用已配置的公共组件

查找参数、数据流和 Mock 替换位置，请打开 [UI 组件流向图](docs/ui-components/index.html)（用浏览器离线查看）。[组件索引与后端接入指南](docs/ui-components/README.md) 列出了数据源、请求格式及修改后的检查项。

在组件调试页复制当前配置，将 TSX 放在目标项目的 `src` 下。保留引用到的公共组件、工具、样式、图片和 npm 依赖即可独立运行。迁移说明和逐组件检查结果见[公共组件复制与独立使用检查](src/uiComponents/component-copy-audit.md)。

## 路由状态页验收

在项目根目录运行 `npm run dev`，打开终端显示的本地地址。

| 场景 | 如何操作 | 预期结果 |
| --- | --- | --- |
| 失效链接 | 在地址栏访问 `/missing/component`，再点「返回组件目录」 | 显示 404「找不到这个页面」，点击后回到首页 `/`。 |
| 页面加载失败 | 在浏览器开发者工具的网络请求屏蔽中添加 `*RatingShowcase.tsx*`，然后访问 `/rating`。看到错误页后解除屏蔽，再点「重新加载」 | 先显示 500，重试后在原地址打开评分页。 |
| 查看组件样式 | 访问 `/http-status`，切换状态码并调整浏览器窗口宽度 | 可以查看九种页面的插画、文案和按钮。此处按钮执行本地演示回调。 |

要检查路由加载器抛出的 HTTP 错误，可在 Vite 开发页面刷新后，在浏览器控制台运行下面的代码。临时路由仅在当前标签页生效，刷新即清除。修改最后一行的状态码可检查 401、403、404、410、429、500、502、503、504。

```js
const entry = performance.getEntriesByType("resource")
  .find(resource => new URL(resource.name).pathname === "/src/routes/index.tsx");
const { default: router } = await import(entry.name);
router.patchRoutes(router.routes[0].id, [{
  path: "__check-status/:code",
  loader({ params }) {
    throw new Response(null, { status: Number(params.code) });
  },
  Component: () => null,
}]);
await router.navigate("/__check-status/429");
```

429 页的「重新加载」在默认 5 秒倒计时结束后可用，「返回组件目录」可以立即点击。以上状态由前端路由展示。部署时需让站点将应用路径交给 `index.html`，浏览器才能在直接打开失效链接时显示项目的 404 页。
