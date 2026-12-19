import { networkError } from "../utils/network/request";
import { isAxiosError } from "axios";
import type { ZodType } from "zod";
import { axiosInstance } from "../services/axios";
import {
  commentActivity, commentMedia, commentReceipt, locatedThread, replyPage, threadPage,
} from "../types/commentApi";
import type { CommentSource } from "../uiComponents/CommentSection/types";

function decode<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) throw new Error("评论接口返回的数据格式不符合约定。");
  return result.data;
}

function page<T extends { next: number | null; items: unknown[] }>(data: T, offset: number) {
  // 防止错误游标使触底加载反复请求同一批数据。
  if (data.next !== null && (!data.items.length || data.next <= offset))
    throw new Error("评论接口返回的下一批位置无效。");
  return data;
}

/** 路径相对于共享 Axios 的 baseURL。身份、角色和作品归属由服务端判定。 */
export function createHttpCommentSource(basePath = "comments"): CommentSource {
  const path = basePath.replace(/\/+$/, "");
  async function post(
    action: string,
    contentId: string,
    fields: object,
    signal?: AbortSignal,
  ) {
    if (!contentId.trim()) throw new Error("接入评论接口需要提供 contentId。");
    const body = fields instanceof FormData ? fields : { contentId, ...fields };
    try {
      return await axiosInstance.post<unknown>(path + "/" + action, body, { signal, timeout: action === "upload" ? 60000 : 10000 });
    } catch (error) {
      if (signal?.aborted) throw error;
      if (isAxiosError(error) && typeof error.response?.data?.message === "string")
        throw new Error(error.response.data.message, {cause:error});
      throw networkError(error) ?? new Error("评论请求失败，请稍后重试。");
    }
  }
  return {
    async list({ contentId }, filter, offset, limit, preview, signal) {
      const { data } = await post("list", contentId, { filter, offset, limit, preview }, signal);
      return page(decode(threadPage, data), offset);
    },
    async replies({ contentId }, parentId, filter, offset, limit, signal) {
      const { data } = await post("replies", contentId, { parentId, filter, offset, limit }, signal);
      return page(decode(replyPage, data), offset);
    },
    async locate({ contentId }, id, preview, signal) {
      const { data, status } = await post("locate", contentId, { id, preview }, signal);
      return status === 204 ? null : decode(locatedThread, data);
    },
    async activity({ contentId }, signal) {
      const { data } = await post("activity", contentId, {}, signal);
      return decode(commentActivity, data);
    },
    async act({ contentId }, command, signal) {
      const { data, status } = await post("act", contentId, { command }, signal);
      if (status !== 204) return decode(commentReceipt, data);
    },
    async upload({ contentId }, file, signal) {
      const form = new FormData();
      form.append("contentId", contentId);
      form.append("file", file, file.name);
      const { data } = await post("upload", contentId, form, signal);
      return decode(commentMedia, data);
    },
  };
}
