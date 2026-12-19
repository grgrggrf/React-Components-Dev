import { axiosGet, axiosPost } from "../services/axios";
import type { RatingSnapshot, RatingSource } from "../uiComponents/Rating/source";

/** 由服务端按登录用户、作品和 requestId 去重，返回当前用户及汇总结果。 */
export function createRatingSource(itemId: string): RatingSource {
  const path = "ratings/" + encodeURIComponent(itemId);
  return {
    load: (signal) => axiosGet<RatingSnapshot>(path, undefined, { signal }),
    publish: (command, signal) => axiosPost<RatingSnapshot>(path, command, { signal }),
  };
}
