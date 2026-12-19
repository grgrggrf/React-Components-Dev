import { axiosPost } from "../../services/axios";
import { isAxiosError } from "axios";

export async function transcribeCaptions(endpoint: string, videoId: string, mediaUrl: string, signal: AbortSignal, timeoutMs = 300000) {
  let data: { lang?: unknown; vtt?: unknown };
  try {
    const address = new URL(endpoint, document.baseURI).href;
    data = await axiosPost<typeof data>(address, { videoId, source: new URL(mediaUrl, document.baseURI).href }, {
      signal, timeout: timeoutMs > 0 ? timeoutMs : 300000,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    if (isAxiosError(error) && typeof error.response?.data?.detail === "string") {
      throw new Error(error.response.data.detail, {cause:error});
    }
    throw new Error("无法连接语音识别服务，请检查接口地址和网络。", {cause:error});
  }
  if (!data || typeof data !== "object") {
    throw new Error("转写服务未就绪，请检查服务地址后重试。");
  }
  if (typeof data.lang !== "string" || !data.lang.trim() || typeof data.vtt !== "string" ||
      !/^WEBVTT\b/.test(data.vtt) || !data.vtt.includes("-->")) throw new Error("服务没有返回有效的带时间戳字幕。");
  return { lang: data.lang, blob: new Blob([data.vtt], { type: "text/vtt;charset=utf-8" }) };
}
