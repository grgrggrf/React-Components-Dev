/** 让浏览器下载已有 Blob，并在发起下载后释放临时 URL。 */
export function downloadBlob(blob: Blob, filename: string): void {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  try {
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    // 给浏览器留出读取下载地址的时间。
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
