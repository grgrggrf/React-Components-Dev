import { useEffect, useRef, useState } from 'react';
import { compressImage, formatBytes, type CompressImageResult } from '../utils';

const messages: Record<CompressImageResult['reason'], string> = {
  compressed: '已重新编码', 'within-limits': '原图已符合要求', 'no-gain': '原图体积更小，保留原图',
  gif: '保留 GIF 原文件', animated: '保留动画原文件', vector: '保留 SVG 矢量原文件',
};

function Preview({ file, title }: { file: File; title: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [dimensions, setDimensions] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = ref.current!;
    image.src = url;
    return () => { image.removeAttribute('src'); URL.revokeObjectURL(url); };
  }, [file]);
  return <figure className="min-w-0">
    <figcaption>{title} · {formatBytes(file.size)} {dimensions}</figcaption>
    <img ref={ref} alt={title} className="mt-2 h-56 w-full rounded border border-app-border object-contain"
      onLoad={e => setDimensions(`· ${e.currentTarget.naturalWidth} × ${e.currentTarget.naturalHeight}`)}
      onError={() => setDimensions('· 当前浏览器无法预览')} />
  </figure>;
}

function Result({ file, quality, maxBytes }: { file: File; quality: number; maxBytes: number }) {
  const [result, setResult] = useState<CompressImageResult>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    compressImage(file, { quality, maxBytes, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setResult(value); })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : '图片解码失败'); });
    return () => controller.abort();
  }, [file, quality, maxBytes]);
  return <div>
    {result && <Preview title="结果" file={result.file} />}
    <p role="status">{result ? messages[result.reason] + (result.metTarget ? '，已达到目标大小。' : '，仍超过目标大小。') : error || '正在处理图片…'}</p>
  </div>;
}

export default function ImageCompressionDemo() {
  const [selection, setSelection] = useState<{ file: File; id: number }>();
  const [quality, setQuality] = useState(0.85);
  const [target, setTarget] = useState('500');
  const maxBytes = Number(target) * 1024;
  const valid = Number.isSafeInteger(maxBytes) && maxBytes > 0;
  return <main className="mx-auto grid max-w-4xl gap-4 p-4 text-app-text">
    <h1 className="text-xl font-semibold">图片压缩</h1>
    <div className="flex flex-wrap items-center gap-4">
      <label>选择图片 <input type="file" accept=".jpg,.jpeg,.png,.apng,.webp,.avif,.bmp,.gif,.svg" onChange={e => {
        const file = e.target.files?.[0];
        if (file) setSelection(previous => ({ file, id: (previous?.id ?? 0) + 1 }));
      }} /></label>
      <label>起始画质 <select className="rounded border border-app-border bg-app-surface p-1" value={quality} onChange={e => setQuality(Number(e.target.value))}>
        {[0.6, 0.75, 0.85, 0.95, 1].map(q => <option key={q}>{q}</option>)}</select></label>
      <label>目标大小（KiB） <input className="w-20 rounded border border-app-border p-1" type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} /></label>
    </div>
    {!valid && <p role="alert">请输入有效的目标大小。</p>}
    {selection && <div className="grid gap-4 sm:grid-cols-2">
      <Preview key={selection.id} file={selection.file} title="原图" />
      {valid && <Result key={`${selection.id}-${quality}-${maxBytes}`} file={selection.file} quality={quality} maxBytes={maxBytes} />}
    </div>}
  </main>;
}
