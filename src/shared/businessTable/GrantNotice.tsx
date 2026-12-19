import { useEffect, useState } from "react";
import { activeGrants, grantRights, grantStatus, isSuper, recipients } from "./governance";
import type { TableAuthority } from "./useGovernance";

function remaining(ms: number) {
  const seconds = Math.ceil(Math.max(ms, 0) / 1000);
  return [seconds >= 86400 && Math.floor(seconds / 86400) + "天", seconds >= 3600 && Math.floor(seconds / 3600) % 24 + "小时",
    seconds >= 60 && Math.floor(seconds / 60) % 60 + "分", seconds % 60 + "秒"].filter(Boolean).join("");
}

export function GrantNotice({ authority }: { authority: TableAuthority }) {
  const { ctx, clockOffset } = authority;
  const { user, state, features: f } = ctx;
  const grants = activeGrants(ctx);
  const [time, setTime] = useState(() => Date.now());
  const [dismissed, dismiss] = useState("");
  const timed = (f.countdown || f.reminder) && grants.some(g => g.end);
  useEffect(() => {
    if (!timed) return;
    const id = window.setInterval(() => setTime(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timed]);
  const now = Math.max(time + clockOffset, ctx.now);
  const last = [state.notice, ...state.log].find(item => item && (item.recipients.includes(user.id) || isSuper(user)));
  const expired = state.grants.find(g => g.status === "已授权" && recipients(g).includes(user.id) && grantStatus(ctx, g) === "已过期"
    && (g.end ?? 0) >= (last?.time ?? 0));
  const message = expired ? grantRights[expired.right] + "授权已到期 · " + expired.field + " · " + new Date(expired.end!).toLocaleString()
    : last && last.actor + " · " + last.message;
  return <>
    {f.notices && message && message !== dismissed && <div className="bt-bulk" role="status">
      {message}<button type="button" onClick={() => dismiss(message)}>知道了</button>
    </div>}
    {grants.map(g => {
      if (!g.end) return null;
      const left = g.end - now;
      const alert = f.reminder && left <= (ctx.reminderSeconds ?? 60) * 1000;
      if (!alert && !f.countdown) return null;
      return <p key={g.id} className="bt-message">
        {ctx.fields.find(field => field.key === g.field)?.label} · {grantRights[g.right]}{" "}
        {alert && <strong>权限即将到期，请及时保存。 </strong>}
        {f.countdown && "剩余 " + remaining(left)}
      </p>;
    })}
  </>;
}
