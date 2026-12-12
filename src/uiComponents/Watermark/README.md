# 水印

从 `uiComponents/Watermark` 导入，依赖 React 和项目已有的 Ant Design。用组件包住需要覆盖的内容：整页使用页面外层，局部使用对应区域。子元素可以照常点击与输入。

```tsx
import { Watermark } from "./uiComponents/Watermark";

<Watermark content={"内部样稿\n林栀 · LC-024"} angle={-22} opacity={24}>
  <article>文档内容</article>
</Watermark>
```

| 参数 | 含义与默认值 |
| --- | --- |
| enabled | 显示水印，默认 true。切换时保留子元素状态。 |
| content、color、fontSize | 多行字符串或行数组，默认双行内部样稿、#54645e、15 px。 |
| image、imageWidth | 图片源、显示宽度（默认 78 px），保持宽高比。远程图片需允许跨域加载。加载失败时使用 content。 |
| layout | staggered 交错平铺（默认）、grid 整齐平铺、corner 右下角单枚。 |
| opacity、angle | 不透明度 0–100，默认 24；角度默认 −22°。 |
| gapX、gapY | 平铺的水平及垂直间距，默认 36、32 px。 |
| className、style | 外层容器样式；保留容器定位以限定水印范围。 |

调试页支持上传本地标志，复制示例时以 data URL 携带图片，可直接在独立页面使用。
