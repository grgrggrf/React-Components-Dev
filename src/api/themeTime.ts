import { axiosGet } from "../services/axios";

/** 相对地址以当前网站为基准；沿用项目统一 Axios Instance。 */
export async function getThemeServerTime(url: string, signal: AbortSignal): Promise<string> {
  const response = await axiosGet<{ utcTime: string }>(url, { _themeTime: Date.now() }, {
    baseURL: window.location.origin,
    signal,
    timeout: 10000,
  });
  if (!response || typeof response.utcTime !== "string") throw new Error("时间接口响应应包含 utcTime 字符串");
  return response.utcTime;
}
