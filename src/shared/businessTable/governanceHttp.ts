import type { GovernanceAdapter, GovernanceSnapshot } from "./governance";

/** GET 读取当前会话的权限快照，POST 执行命令并返回最新快照。身份由服务端会话确定。 */
export function createGovernanceAdapter(baseUrl: string, request: typeof fetch = fetch): GovernanceAdapter {
  const endpoint = (id: string) => baseUrl.replace(/\/+$/, "") + "/" + encodeURIComponent(id) + "/governance";
  async function send(tableId: string, signal: AbortSignal, body?: string): Promise<GovernanceSnapshot> {
    const response = await request(endpoint(tableId), {
      method: body === undefined ? "GET" : "POST", signal, cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(typeof error?.message === "string" ? error.message : "表格授权服务请求失败（" + response.status + "）");
    }
    return response.json();
  }
  return {
    load: (tableId, signal) => send(tableId, signal),
    execute: (tableId, command, signal) => send(tableId, signal, JSON.stringify(command)),
  };
}
