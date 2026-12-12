import axios from "axios";
import type { AxiosRequestConfig, AxiosResponse } from "axios";
// 请求配置继续使用 Axios 原生类型；URL、请求方法和数据由下方函数传入，
//避免同一个参数在多个位置出现。其余选项（如 headers、signal、timeout）照常支持。
type GetConfig = Omit<AxiosRequestConfig, "url" | "method" | "params" | "data">;
type PostConfig<Body> = Omit<
  AxiosRequestConfig<Body>,
  "url" | "method" | "data"
>;
export const axiosInstance = axios.create({
  // 默认走同源代理。配置地址仅影响显式发出的请求，不会自动启用真实数据源。
  baseURL: import.meta.env?.VITE_API_BASE_URL?.trim() || "/api",
  timeout: 10000,
});

async function axiosGet<Response, Params = Record<string, unknown>>(
  url: string,
  params?: Params,
  config?: GetConfig,
): Promise<Response> {
  const response = await axiosInstance.get<Response>(url, {
    ...config,
    params,
  });
  return response.data;
}
async function axiosPost<Response, Body = unknown>(
  url: string,
  body?: Body,
  config?: PostConfig<Body>,
): Promise<Response> {
  const response = await axiosInstance.post<
    Response,
    AxiosResponse<Response>,
    Body
  >(url, body, config);
  return response.data;
}
export { axiosPost, axiosGet };
