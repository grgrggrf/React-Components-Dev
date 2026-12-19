import { networkError } from "../utils/network/request";
import { isAxiosError } from "axios";
import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router";
import { HttpStatusPage } from "../uiComponents/HttpStatusPage/HttpStatusPage";
import { httpStatusCodes, type HttpStatusCode } from "../uiComponents/HttpStatusPage/presets";

// 仅覆盖工作台与组件演示不同的业务文案，其余沿用组件预设。
const messages: Partial<Record<HttpStatusCode, { title?: string; description: string }>> = {
  401: { description: "访问此页面需要有效的登录凭证。请重新登录后再试。" },
  403: { description: "当前账号没有访问此页面的权限。如需访问，请联系管理员。" },
  410: { description: "此内容已被移除，你可以返回组件目录继续浏览。" },
  429: { description: "当前请求过于频繁，请稍等片刻再重新加载。" },
  500: { description: "加载此页面时遇到了问题。你可以重新加载，或返回组件目录。" },
  502: { description: "网关未能从上游服务取得有效响应，请稍后重试。" },
  503: { title: "服务暂时不可用", description: "服务可能正在维护或暂时繁忙，请稍后重试。" },
  504: { title: "服务响应超时", description: "等待上游服务响应超时，请稍后重试。" },
};

export default function RouteErrorPage() {
  const error = useRouteError();
  const navigate = useNavigate();
  let status: number | undefined;
  if (isRouteErrorResponse(error)) status = error.status;
  else if (isAxiosError(error)) status = error.response?.status;

  const failure = networkError(error);
  if (typeof failure?.code === "number") status = failure.code;
  const chunk = error instanceof Error && /dynamically imported module|loading chunk|module script/i.test(error.message);
  const offline = !status && (failure?.code === "offline" || !navigator.onLine);
  const connection = !status && (chunk || offline || failure?.code === "network" || failure?.code === "timeout");
  const code = httpStatusCodes.find(value => value === status) ?? 500;
  const canRetry = code === 429 || code >= 500;
  return (
    <main>
      <HttpStatusPage
        code={code}
        {...(connection ? {
          title: offline ? "当前设备离线" : chunk ? "页面资源加载失败" : "暂时无法连接服务",
          description: failure?.message ?? "请检查网络连接，然后重新加载页面。",
        } : messages[code])}
        primaryLabel={canRetry ? "重新加载" : "返回组件目录"}
        secondaryLabel={canRetry ? "返回组件目录" : ""}
        onAction={action => {
          if (action === "primary" && canRetry) window.location.reload();
          else void navigate("/", { replace: true });
        }}
      />
    </main>
  );
}
