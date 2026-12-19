import { useEffect, useMemo, useState } from "react";
import { useRequest } from "../../shared/network/context";
import { bindPage, isEndpoint } from "./bindings";
import type { LandingPageProps, LandingSource, LandingBlock } from "./landing";

type Result = { value?: unknown; error?: string; retry: () => void };

export function usePageData(
  config: LandingPageProps["config"],
  load?: LandingPageProps["loadData"],
  editing?: boolean,
) {
  const run = useRequest();
  const sources = config.sources;
  const batch = useMemo(
    () => ({
      load,
      requests: editing ? [] : (sources?.filter((s) => s.mode === "api") ?? []),
    }),
    [sources, editing, load],
  );
  const [response, setResponse] = useState<{ batch: typeof batch; results: Map<string, Result> }>();
  useEffect(() => {
    if (!batch.load || !batch.requests.length) return;
    const read = batch.load;
    const controller = new AbortController();
    const { signal } = controller;
    // 同一来源可以绑定多个区块。每个来源独立完成，重试时保留其他区块的数据。
    function update(id: string, result?: Result) {
      if (signal.aborted) return;
      setResponse((previous) => {
        const results = new Map(previous?.batch === batch ? previous.results : undefined);
        if (result) results.set(id, result);
        else results.delete(id);
        return { batch, results };
      });
    }
    async function fetchSource(source: LandingSource) {
      const retry = () => {
        update(source.id);
        void fetchSource(source);
      };
      try {
        if (!isEndpoint(source.endpoint)) throw new Error("接口地址无效");
        const value = await run("读取布局数据", (s) => read(source.endpoint, s), { signal, read: true });
        update(source.id, { value, retry });
      } catch (error) {
        update(source.id, { error: error instanceof Error ? error.message : "加载失败", retry });
      }
    }
    batch.requests.forEach((source) => void fetchSource(source));
    return () => controller.abort();
  }, [batch, run]);

  return useMemo(() => {
    const data = new Map<string, unknown>();
    const states = new Map<string, { message: string; retry?: () => void }>();
    const results = response?.batch === batch ? response.results : undefined;
    for (const source of sources ?? []) {
      if (editing || source.mode === "mock") {
        try {
          data.set(source.id, JSON.parse(source.mock));
        } catch {
          states.set(source.id, { message: source.name + " 的 Mock 数据无效" });
        }
        continue;
      }
      const result = results?.get(source.id);
      if (!result)
        states.set(source.id, { message: source.name + (load ? " 正在加载…" : " 未接入数据接口") });
      else if (result.error !== undefined)
        states.set(source.id, { message: source.name + " · " + result.error, retry: result.retry });
      else data.set(source.id, result.value);
    }
    const { page, invalid } = bindPage(config, data);
    function status(block: LandingBlock) {
      if (!block.binding) return;
      const id = block.binding.source;
      if (invalid.has(block.id)) return { message: "数据格式或字段路径不符", retry: results?.get(id)?.retry };
      if (!data.has(id)) return states.get(id) ?? { message: "找不到绑定的数据源", retry: undefined };
    }
    return { page, status };
  }, [config, response, batch, sources, load, editing]);
}
