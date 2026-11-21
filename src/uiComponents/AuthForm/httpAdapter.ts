import type { AuthAdapter, AuthChallenge } from "./adapter";

export interface AuthHttpOptions {
  /** 例如 /api/auth 。以下路径都相对于此地址。 */
  baseUrl: string;
  paths?: Partial<typeof defaultPaths>;
  fetch?: typeof fetch;
  /** 跨域 Cookie 认证时可选 include，服务端需支持凭证和 CSRF 防护。 */
  credentials?: RequestCredentials;
  confirmDevice?: AuthAdapter["confirmDevice"];
}
const defaultPaths = {
  challenge: "challenges",
  verify: "challenges/verify",
  sendCode: "codes",
  login: "login",
  register: "register",
  reset: "password/reset",
};

/** JSON POST 接口适配器。服务端自行决定该操作是否需要验证。 */
export function createHttpAuthAdapter(options: AuthHttpOptions): AuthAdapter {
  const paths = { ...defaultPaths, ...options.paths };
  async function post(path: string, body: object, signal: AbortSignal) {
    const response = await (options.fetch ?? fetch)(
      options.baseUrl.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, ""),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: options.credentials ?? "same-origin",
        body: JSON.stringify(body),
        signal,
      },
    );
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new Error(
        typeof data?.message === "string" ? data.message : "请求失败（HTTP " + response.status + "）。",
      );
    }
    return response;
  }
  return {
    async createChallenge(context, _policy, signal) {
      const response = await post(paths.challenge, context, signal);
      if (response.status === 204) return null;
      const data = (await response.json()) as { challenge: AuthChallenge | null };
      if (!data || !("challenge" in data)) throw Error("验证服务未返回题目。");
      return data.challenge;
    },
    async verifyChallenge(context, challengeId, answer, signal) {
      const response = await post(paths.verify, { ...context, challengeId, answer }, signal);
      const data = await response.json();
      if (typeof data?.ticket !== "string" || !data.ticket) throw Error("验证服务未返回凭证。");
      return data.ticket;
    },
    async requestCode(context, ticket, signal) {
      const response = await post(paths.sendCode, { ...context, ticket }, signal);
      const data = await response.json();
      if (!Number.isFinite(data?.resendAt)) throw Error("发码服务未返回有效的重发时间。");
      return { resendAt: data.resendAt as number };
    },
    async authenticate(context, input, signal) {
      await post(paths[context.mode], { ...context, ...input }, signal);
    },
    async requestReset(email, signal) {
      await post(paths.reset, { email }, signal);
    },
    confirmDevice: options.confirmDevice,
  };
}
