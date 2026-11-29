import { useEffect, useState } from "react";
import { Button, Result } from "antd";
import { HttpStatusPage, type HttpStatusPageProps } from "../../uiComponents/HttpStatusPage/HttpStatusPage";
import { httpStatusPresets } from "../../uiComponents/HttpStatusPage/presets";

type Outcome = { title: string; description: string; items?: string[]; next?: "login" | "account" };
const workspace: Outcome = { title: "我的工作台", description: "项目和最近访问的内容已就绪。", items: ["团队项目", "组件开发指南"] };

// 本地演示回调。在业务页面将 onAction 接到登录、权限申请或实际的数据重试逻辑。
export function StatusExample(props: Omit<HttpStatusPageProps, "onAction">) {
  const [outcome, setOutcome] = useState<Outcome>();
  const [pending, setPending] = useState<"primary" | "secondary">();
  const { code } = props;
  const preset = httpStatusPresets[code];
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setPending(undefined);
      setOutcome(code === 503 ? { title: "维护仍在进行", description: "服务恢复时间待定，请稍后再查看。" } :
        { title: preset.context, description: "本次演示已重新加载。", items: code === 504 ? ["本月访问量　12,480", "较上月增长　8%"]
          : code === 429 ? ["图标库 · CommonIcon", "下拉框 · DropdownSelect"] : ["设计规范", "组件使用指南"] });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [pending, code, preset.context]);
  function handleAction(action: "primary" | "secondary") {
    if (action === "secondary") {
      if (code === 403) setOutcome({ title: "切换演示账号", description: "可以使用已有项目权限的设计组账号。", next: "account" });
      else if (code === 503) setPending("secondary");
      else if (code === 504) setOutcome({ title: "报表列表", description: "可以查看以下团队报表。", items: ["本月访问概览", "组件使用情况"] });
      else setOutcome(workspace);
      return;
    }
    switch (code) {
      case 401: setOutcome({ title: "登录工作台", description: "使用演示账号登录后回到工作台。", next: "login" }); break;
      case 403: setOutcome({ title: "访问申请已提交", description: "演示申请已记录，授权后即可打开团队项目。" }); break;
      case 404: setOutcome({ title: "组件目录", description: "浏览工作台中的公共组件。", items: ["图标库", "下拉框", "进度条"] }); break;
      case 410: setOutcome({ title: "作品集", description: "还可以浏览这些作品。", items: ["品牌图标设计", "交互组件图集"] }); break;
      case 503: setOutcome({ title: "服务状态", description: "例行维护进行中，恢复时间待定。", items: ["工作台 · 维护中", "帮助中心 · 运行正常"] }); break;
      default: setPending("primary");
    }
  }
  if (!outcome) return <HttpStatusPage {...props} busyAction={pending} onAction={handleAction} />;
  return <Result status="info" title={outcome.title} subTitle={outcome.description}
    extra={<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
      {outcome.next && <Button type="primary" onClick={() => setOutcome(outcome.next === "account"
        ? { title: "团队项目", description: "已切换至设计组演示账号。", items: ["组件规范", "设计资产"] } : workspace)}>
        {outcome.next === "login" ? "使用演示账号登录" : "使用设计组账号"}
      </Button>}
      <Button onClick={() => setOutcome(undefined)}>返回状态页</Button>
    </div>}>
    {outcome.items && <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
      {outcome.items.map(item => <li key={item}>{item}</li>)}
    </ul>}
  </Result>;
}
