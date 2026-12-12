# compressVideo

将超过目标大小的本地视频转码为更小的附件。适用于巡检录像、工单现场视频、电商反馈等上传场景。比如 200 MiB 的视频以 50 MiB 为目标时，实际可压到多小取决于时长、原始码率、内容和设备编码能力。

```ts
import { compressVideo } from '../utils';

const controller = new AbortController();
const task = compressVideo(file, {
  maxBytes: 50 * 1024 * 1024,
  maxDimension: 1280,
  signal: controller.signal,
  onProgress: fraction => console.log(Math.round(fraction * 100) + '%'),
});
// 在取消按钮或关闭弹窗的事件里调用 controller.abort()。
const { file: output, metTarget, reason } = await task;
```

## 参数与返回值

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `file` | 必填 | 用户选择的浏览器 `File`。 |
| `maxBytes` | 50 MiB | 期望的最大字节数，必须为正安全整数。原件大小已达标时直接返回。 |
| `maxDimension` | 1280 | 转码时的最长边，单位为像素，整数且至少为 2。按原比例缩小，宽高对齐到偶数。 |
| `signal` | 无 | 取消读取或编码，Promise 以 `signal.reason` 拒绝，释放 Worker。 |
| `onProgress` | 无 | 接收 0 到 1 的编码进度，最多每个整数百分点一次。请等待 Promise 完成后使用文件。 |

`file` 是选定的较小文件或原件。`metTarget` 表示其实际字节数是否小于等于 `maxBytes`。参数错误抛出 `RangeError`。

| `reason` | 结果 |
| --- | --- |
| `within-limits` | 原文件已经达到字节目标，跳过解码。 |
| `compressed` | 得到了比原文件小的输出，仍需查看 `metTarget`。 |
| `no-gain` | 编码结果没有减小，返回原文件。 |
| `budget-too-low` | 目标体积与时长留给视频的码率低于 200 kbit/s，保留原件。 |
| `unsupported` | 设备、编解码器、封装格式或轨道组合不支持，保留原件。 |
| `failed` | 读取、编码或生成输出时失败，保留原件。 |

## 格式与性能

- 依赖 [Mediabunny](https://github.com/Vanilagy/mediabunny) 和浏览器 WebCodecs。超出目标时才加载模块 Worker。部署使用 HTTPS 或 localhost；实际可用的编解码器取决于浏览器和设备。
- 在 Worker 中通过 `BlobSource` 按需读取输入。常见候选容器有 MP4、MOV、WebM 和 MKV。处理一条视频轨和至多一条音轨。若转换器报告丢弃轨道，放弃该输出方案。用于归档、需要完整保留封装元数据的场景应保存原件。
- 优先尝试 MP4（H.264/AAC），初始化检查无法保留全部轨道时尝试 WebM（VP9/Opus）。输出名称、MIME 随容器更新，保留原文件修改时间。
- 视频码率按时长和目标体积估算，预留 6% 封装与波动空间，有音轨时另留 128 kbit/s。视频码率上限为 5 Mbit/s。可复用的同编码低码率音轨优先复制，其他音轨按预算编码。
- 完整编码一次后按实际大小选结果。输出保存在内存中，批量选择大视频时用 `for…of` 逐个 `await`，可降低峰值内存。页面关闭、组件卸载或用户移除任务时调用 `abort()`。
