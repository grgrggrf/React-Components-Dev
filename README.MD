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

## 营收分析

从「数据展示 → 营收分析」进入 `/revenue-analytics`。按企业、部门、产品查看营收、增长和目标，按当前筛选导出 Excel、PDF、PNG 或 CSV。详见[示例数据与 HTTP 接入](src/uiComponents/RevenueAnalytics/README.md)。

## 多语言与翻译

工作台顶部的地球按钮支持简体中文、English、日本語、한국어、Français 和 Español。首次访问默认自动选择。优先级为链接 `?lang=ja`、手动偏好、账号、浏览器语言、地区、时区、中文。可选的账号和地区提示由服务器注入，默认不访问定位接口。切换后会同步导航、目录、搜索、面包屑、常用操作、已接入的调试页文案及 Ant Design 语言。未收录的旧页面说明、业务内容和用户输入保留原文。

- [语言切换](src/uiComponents/LanguageSwitcher/README.md) 在 `/language-switcher` 体验自动判断、地区冲突、先询问和日期及金额本地化。
- [文本翻译](src/uiComponents/TextTranslator/README.md) 在 `/text-translator` 体验文本、评论、客服、字幕、小说与商品。默认词库只覆盖示例，可切换浏览器翻译或接入自有 HTTP 服务。

## 工作台方案收藏

在调试页的复制按钮旁点击「收藏方案」。同一个图标可以分别保留红色 32 px、黄色 42 px 等配置。顶部「我的收藏」可搜索、对比、应用或直接复制保存时的 TSX。

方案保存在当前浏览器的 IndexedDB，清理站点数据会丢失。工作台功能、通用列表和业务作品收藏的边界见[工作台方案收藏说明](src/components/WorkbenchPresets/README.md)。

## 二维码

在工作台搜索「二维码」或打开 `/qr-code`，可配置 APP 下载、门票核销、扫码支付、状态模拟、扫码登录、视频分享和个人名片。下载链接为示例，扫码业务默认使用本地演示会话。[组件迁移、下载入口与服务端接入](src/uiComponents/QRCode/README.md)。

## 路由状态页验收

在项目根目录运行 `npm run dev`，打开终端显示的本地地址。

| 场景         | 如何操作                                                                                                                  | 预期结果                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 失效链接     | 在地址栏访问 `/missing/component`，再点「返回组件目录」                                                                   | 显示 404「找不到这个页面」，点击后回到首页 `/`。               |
| 页面加载失败 | 在浏览器开发者工具的网络请求屏蔽中添加 `*RatingShowcase.tsx*`，然后访问 `/rating`。看到错误页后解除屏蔽，再点「重新加载」 | 先显示 500，重试后在原地址打开评分页。                         |
| 查看组件样式 | 访问 `/http-status`，切换状态码并调整浏览器窗口宽度                                                                       | 可以查看九种页面的插画、文案和按钮。此处按钮执行本地演示回调。 |

要检查路由加载器抛出的 HTTP 错误，可在 Vite 开发页面刷新后，在浏览器控制台运行下面的代码。临时路由仅在当前标签页生效，刷新即清除。修改最后一行的状态码可检查 401、403、404、410、429、500、502、503、504。

```js
const entry = performance
  .getEntriesByType("resource")
  .find(
    (resource) => new URL(resource.name).pathname === "/src/routes/index.tsx",
  );
const { default: router } = await import(entry.name);
router.patchRoutes(router.routes[0].id, [
  {
    path: "__check-status/:code",
    loader({ params }) {
      throw new Response(null, { status: Number(params.code) });
    },
    Component: () => null,
  },
]);
await router.navigate("/__check-status/429");
```

429 页的「重新加载」在默认 5 秒倒计时结束后可用，「返回组件目录」可以立即点击。以上状态由前端路由展示。部署时需让站点将应用路径交给 `index.html`，浏览器才能在直接打开失效链接时显示项目的 404 页。
