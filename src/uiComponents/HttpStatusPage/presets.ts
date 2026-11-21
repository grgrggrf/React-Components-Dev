export const httpStatusCodes = [401, 403, 404, 410, 429, 500, 502, 503, 504] as const;
export type HttpStatusCode = (typeof httpStatusCodes)[number];

export const httpStatusPresets = {
  401: { reason: "Unauthorized", label: "需要登录", title: "请登录后查看", description: "登录后会回到你刚才打开的工作台。", primary: "去登录", secondary: "", context: "私人工作台" },
  403: { reason: "Forbidden", label: "没有权限", title: "你还没有访问权限", description: "这个项目仅对团队成员开放，可以申请加入或切换账号。", primary: "申请权限", secondary: "切换账号", context: "团队项目" },
  404: { reason: "Not Found", label: "页面不存在", title: "找不到这个页面", description: "这个地址可能已经变更。你可以在组件目录里继续查找。", primary: "返回组件目录", secondary: "", context: "组件文档" },
  410: { reason: "Gone", label: "内容已下线", title: "这份内容已下线", description: "这份作品已从作品集移除，你仍然可以浏览其他作品。", primary: "查看其他作品", secondary: "", context: "作品集" },
  429: { reason: "Too Many Requests", label: "访问频繁", title: "访问有点频繁", description: "短时间内查询次数较多，请稍等片刻再试。", primary: "重新查询", secondary: "", context: "搜索结果" },
  500: { reason: "Internal Server Error", label: "服务出错", title: "页面暂时无法加载", description: "服务处理这次请求时遇到了问题，可以重新加载。", primary: "重新加载", secondary: "返回工作台", context: "项目概览" },
  502: { reason: "Bad Gateway", label: "网关异常", title: "服务连接暂时异常", description: "工作台暂时无法从文档服务取得有效响应，请稍后重试。", primary: "重新加载", secondary: "返回工作台", context: "文档中心" },
  503: { reason: "Service Unavailable", label: "服务维护", title: "服务正在维护", description: "工作台正在进行例行维护。你可以查看维护进度，稍后再来。", primary: "查看服务状态", secondary: "稍后重试", context: "工作台" },
  504: { reason: "Gateway Timeout", label: "网关超时", title: "报表加载超时", description: "报表服务未能及时响应。你可以重新加载，或先查看其他报表。", primary: "重新加载报表", secondary: "返回报表列表", context: "报表详情" },
} satisfies Record<HttpStatusCode, { reason: string; label: string; title: string; description: string; primary: string; secondary: string; context: string }>;
