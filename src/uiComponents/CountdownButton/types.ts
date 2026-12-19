export type CountdownMode = "local" | "server" | "reward";
export type CountdownVariant = "ring" | "bar" | "wide";
export interface CountdownSession {
  taskId: string;
  /** 由服务端创建，同一用户和任务的重试沿用相同标识。 */
  sessionId: string;
}
export type CountdownGrant = CountdownSession & {
  status: "granted";
  receiptId: string;
  /** 奖励模式必须由服务端确认已验证平台回执。 */
  rewardVerified?: boolean;
};
export type CountdownReply =
  | { status: "empty"; taskId: string }
  | (CountdownSession & { status: "waiting"; remainingMs: number })
  | (CountdownSession & { status: "denied"; reason: string })
  | (CountdownSession & { status: "pending" })
  | CountdownGrant;

export interface CountdownSource {
  /** 创建或恢复任务。同一任务重复调用不得重新开始计时或重复结算。 */
  open(taskId: string, signal: AbortSignal): Promise<CountdownReply>;
  /** 尝试一次放行，服务端按身份、任务、会话去重。 */
  claim(session: CountdownSession, signal: AbortSignal): Promise<CountdownReply>;
  /** 只读查询。已处理返回原回执，未处理返回等待状态，处理中返回 pending。 */
  check(session: CountdownSession, signal: AbortSignal): Promise<CountdownReply>;
}

export type CountdownPhase =
  "opening" | "counting" | "ready" | "claiming" | "checking" | "retry" | "empty" | "done";
export interface CountdownStatus {
  phase: CountdownPhase;
  remaining: number;
  message?: string;
}

export interface CountdownAppearance {
  variant?: CountdownVariant;
  /** false 时仅更新数字，始终尊重系统的减少动画设置。 */
  motion?: boolean;
  /** 倒计时时的后缀，例如“秒后跳过”。 */
  waitingText?: string;
  readyText?: string;
  completedText?: string;
  emptyText?: string;
  /** 完成色及进度色，使用六位十六进制颜色。 */
  accent?: string;
  radius?: number;
  /** 等待阶段深色底的不透明度，范围 0 到 1。 */
  opacity?: number;
  className?: string;
}
export type CountdownButtonProps = CountdownAppearance & {
  /** 本地倒计时秒数，远端模式仅用作进度条总时长。 */
  seconds?: number;
  /** 仅暂停页面动画和本地计时，不能暂停真实服务端的截止时间。 */
  paused?: boolean;
  auto?: boolean;
  onStatusChange?: (status: CountdownStatus) => void;
  /** 每次挂载至多通知一次。受保护资源由业务接口再次鉴权。 */
  onComplete?: (result: CountdownGrant | { status: "local" }) => void;
} & (
    | { mode?: "local"; allowEarly?: boolean; source?: never; taskId?: never }
    | { mode: "server" | "reward"; source: CountdownSource; taskId: string; allowEarly?: never }
  );
