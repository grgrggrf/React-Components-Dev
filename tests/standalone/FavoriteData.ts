import { useState } from "react";
import { createFavoriteMock, useFavoriteLibrary, type FavoriteFault } from "../../src/shared/favorites";

export const work = { id: "qa", name: "收藏独立测试", type: "视频", count: 0 };

export function useTestLibrary() {
  const [source] = useState(() => {
    const fault = new URLSearchParams(location.search).get("fault") as FavoriteFault;
    return createFavoriteMock(undefined, { fault, latency: 100 });
  });
  return useFavoriteLibrary(source);
}
