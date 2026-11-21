import type { AuthAction, AuthChannel, AuthMode, AuthPolicy, ChallengeMethod } from "./config";

export interface AuthContext {
  action: AuthAction;
  mode: AuthMode;
  channel: AuthChannel;
  account: string;
}
export type AuthChallenge = { id: string; expiresAt: number } & (
  | { method: "point"; order: string[]; tiles: string[] }
  | ({ method: "letters" } & ({ sample: string; imageUrl?: never } | { imageUrl: string; sample?: never }))
  | { method: "managed"; providerData?: unknown }
  | { method: "sequence"; frames: number[] }
  | { method: "timing"; zones: number[] }
);
export type AuthAnswer = string | number[] | string[];
export interface AuthAdapter {
  demo?: boolean;
  createChallenge(
    context: AuthContext,
    policy: AuthPolicy,
    signal: AbortSignal,
  ): Promise<AuthChallenge | null>;
  verifyChallenge(context: AuthContext, id: string, answer: AuthAnswer, signal: AbortSignal): Promise<string>;
  requestCode(
    context: AuthContext,
    ticket: string | null,
    signal: AbortSignal,
  ): Promise<{ resendAt: number; demoCode?: string }>;
  authenticate(
    context: AuthContext,
    input: { ticket: string | null; password?: string; code?: string; deviceProof?: string },
    signal: AbortSignal,
  ): Promise<void>;
  requestReset(email: string, signal: AbortSignal): Promise<void>;
  confirmDevice?(context: AuthContext, signal: AbortSignal): Promise<string>;
}
export const pointLabels: Record<string, string> = {
  leaf: "叶子",
  key: "钥匙",
  star: "星星",
  umbrella: "雨伞",
  fish: "小鱼",
};
function shuffle<T>(items: readonly T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
/** 仅用于本地演示。生产适配器应由服务端决定策略、核验凭证和执行账户操作。 */
export function createDemoAuthAdapter(): AuthAdapter {
  const questions = new Map<
    string,
    { scope: string; method: ChallengeMethod; answer: AuthAnswer; expires: number }
  >();
  const tickets = new Map<string, { scope: string; expires: number }>();
  const codes = new Map<string, { mode: AuthMode; value: string; expires: number; resendAt: number }>();
  const scope = (c: AuthContext) => JSON.stringify([c.action, c.mode, c.channel, c.account]);
  const dest = (c: AuthContext) => JSON.stringify([c.channel, c.account]);
  let serial = 0;
  function consume(c: AuthContext, ticket: string | null) {
    const key = ticket ?? "off:" + scope(c),
      record = tickets.get(key);
    if (!record || record.scope !== scope(c) || record.expires <= Date.now())
      throw Error("验证已失效，请重新操作。");
    tickets.delete(key);
  }
  return {
    demo: true,
    async createChallenge(c, policy) {
      for (const map of [questions, tickets, codes])
        for (const [id, r] of map) if (r.expires <= Date.now()) map.delete(id);
      const expiresAt = Date.now() + 120000;
      if (policy.mode === "off") {
        tickets.set("off:" + scope(c), { scope: scope(c), expires: expiresAt });
        return null;
      }
      const method = policy.mode === "fixed" ? policy.fixed : shuffle(policy.pool)[0];
      if (!method) throw Error("请至少选择一种候选验证方式。");
      const base = { id: "q" + ++serial, expiresAt };
      let challenge: AuthChallenge, answer: AuthAnswer;
      switch (method) {
        case "point": {
          const tiles = shuffle(Object.keys(pointLabels)),
            order = shuffle(tiles).slice(0, 3);
          answer = order;
          challenge = { ...base, method, tiles, order };
          break;
        }
        case "sequence": {
          const frames = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4);
          answer = frames;
          challenge = { ...base, method, frames };
          break;
        }
        case "timing": {
          const zones = shuffle([13, 35, 59, 73]).slice(0, 2);
          answer = zones;
          challenge = { ...base, method, zones };
          break;
        }
        case "letters": {
          const sample = shuffle([..."ABCDEFGHJKLMNPQRSTUVWXYZ2346789"])
            .slice(0, 4)
            .join("");
          answer = sample;
          challenge = { ...base, method, sample };
          break;
        }
        case "managed":
          answer = "demo-confirm";
          challenge = { ...base, method };
          break;
      }
      questions.set(base.id, { scope: scope(c), method, answer, expires: expiresAt });
      return challenge;
    },
    async verifyChallenge(c, id, answer) {
      const q = questions.get(id);
      questions.delete(id);
      if (!q || q.scope !== scope(c) || q.expires <= Date.now()) throw Error("题目已过期，请换一题。");
      const valid =
        q.method === "timing" && Array.isArray(q.answer) && Array.isArray(answer)
          ? answer.length === 2 &&
            answer.every(
              (n, i) => typeof n === "number" && n >= Number(q.answer[i]) && n <= Number(q.answer[i]) + 17,
            )
          : JSON.stringify(q.answer) === JSON.stringify(answer);
      if (!valid) throw Error("验证未通过，请换一题。");
      const ticket = "v" + ++serial;
      tickets.set(ticket, { scope: scope(c), expires: Date.now() + 120000 });
      return ticket;
    },
    async requestCode(c, ticket) {
      consume(c, ticket);
      const key = dest(c),
        now = Date.now();
      if ((codes.get(key)?.resendAt ?? 0) > now) throw Error("请等待倒计时结束再发码。");
      const demoCode = String(Math.floor(100000 + Math.random() * 900000)),
        resendAt = now + 60000;
      codes.set(key, { mode: c.mode, value: demoCode, expires: now + 300000, resendAt });
      return { demoCode, resendAt };
    },
    async authenticate(c, input) {
      consume(c, input.ticket);
      if (c.channel === "email" || c.channel === "sms") {
        const record = codes.get(dest(c));
        if (
          !record?.value ||
          record.mode !== c.mode ||
          record.expires <= Date.now() ||
          input.code !== record.value
        )
          throw Error("验证码错误或已过期，请重新获取。");
        record.value = "";
      }
      if (c.channel === "passkey" && input.deviceProof !== "demo-device") throw Error("请确认演示设备。");
    },
    async requestReset() {},
    async confirmDevice() {
      return "demo-device";
    },
  };
}
