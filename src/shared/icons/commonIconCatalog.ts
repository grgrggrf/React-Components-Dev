import { characterIcons } from "./characterIcons";
import { cartoonMascots } from "./cartoonMascots";
import { componentIcons } from "./componentIcons";
import { ratingFaces, ratingPaths } from "./ratingMarks";

export type CommonIconCategory = "video" | "shopping" | "reading" | "social" | "ai" | "comics" | "art" | "automotive" | "theme" | "website" | "task"
  | "files" | "data" | "office" | "layout";

export const websiteIconPalette = {
  lightOutline: "#26344a", lightAccent: "#1668dc",
  darkOutline: "#e6edf7", darkAccent: "#79b1ff",
};
export type WebsiteIconPalette = typeof websiteIconPalette & { lightDetail?: string; darkDetail?: string };

const websiteIcons = [
  { name: "site-workbench", label: "组件工作台", description: "四块模块组成的工作台标志" },
  { name: "site-docs", label: "文档站", description: "展开的书页与书签" },
  { name: "site-tools", label: "开发工具站", description: "终端窗口与命令提示符" },
  { name: "site-portfolio", label: "作品集", description: "取景框中的山形与太阳" },
  { name: "site-fold", label: "折序", description: "办公协作与项目管理，蓝色纸带连续翻折",
    palette: { lightOutline: "#294EB7", lightAccent: "#618BFA", lightDetail: "#162E78", darkOutline: "#93AEFF", darkAccent: "#CFDBFF", darkDetail: "#587DE5" } },
  { name: "site-fox", label: "栗尾", description: "动物社区与个人博客，尖耳狐狸环抱蓬尾",
    palette: { lightOutline: "#BD4826", lightAccent: "#EE884D", lightDetail: "#6C2B23", darkOutline: "#F48B58", darkAccent: "#FFBF82", darkDetail: "#663423" } },
  { name: "site-arches", label: "双岸", description: "商务与企业服务，墨绿和金色双拱门",
    palette: { lightOutline: "#176052", lightAccent: "#BA8C39", darkOutline: "#83CFB7", darkAccent: "#EDC47D" } },
  { name: "site-whale", label: "浮鲸", description: "动物与在线学习平台，鲸鱼翘尾喷水",
    palette: { lightOutline: "#275E89", lightAccent: "#269CA9", lightDetail: "#F4F8F7", darkOutline: "#74B1E2", darkAccent: "#67D5D3", darkDetail: "#163956" } },
  { name: "site-sprout", label: "芽团", description: "卡通与亲子成长，带有嫩芽的团子",
    palette: { lightOutline: "#42762E", lightAccent: "#94BC45", lightDetail: "#FBF6CB", darkOutline: "#A8D36A", darkAccent: "#E0EF91", darkDetail: "#25402C" } },
  { name: "site-podcast", label: "声环", description: "播客与音频媒体，环形声波围绕播放三角",
    palette: { lightOutline: "#6C3F99", lightAccent: "#CD648E", darkOutline: "#C49AF2", darkAccent: "#F4A2C4" } },
] as const;
export type WebsiteIconName = (typeof websiteIcons)[number]["name"];
export function isWebsiteIcon(name: string): name is WebsiteIconName {
  return name.startsWith("site-") && websiteIcons.some(icon => icon.name === name);
}

const ratingIcons = [
  { name: "star-filled", label: "实心星星", fillPath: ratingPaths.star, description: "星级评分、已收藏和视频收藏" },
  { name: "heart-filled", label: "实心爱心", fillPath: ratingPaths.heart, description: "爱心评分、已喜欢和点赞" },
  { name: "diamond", label: "实心菱形", fillPath: ratingPaths.diamond, description: "菱形评分和等级标记" },
  { name: "segment", label: "分段条", fillPath: ratingPaths.segment, description: "分段评分和进度刻度" },
  ...ratingFaces.map((face, index) => ({ ...face, description: `满意度评分表情 · ${index + 1} 分 · ${face.label}` })),
] as const;

/** 常用图标清单：两种外观共用名称；categories 支持一个图标属于多个使用场景。 */
export const commonIconCatalog = [
  ...ratingIcons.map(icon => ({ ...icon, color: "#7654d6", categories: ["social"] as const, businessOnly: true as const })),
  { name: "search", label: "搜索", color: "#8ed7ed", description: "放大镜查找内容，动画时轻轻探寻" },
  { name: "star", label: "五角星", color: "#efbf67", description: "小星星、收藏和滚动滑块 star", categories: ["social"] },
  { name: "leaf", label: "叶子", color: "#80bc98", description: "自然、绿叶和滚动滑块 leaf" },
  { name: "rocket", label: "火箭", color: "#e4a478", description: "启动、加速和滚动滑块 rocket" },
  { name: "settings", label: "设置", color: "#b5a4ed", description: "齿轮配置选项，动画时缓慢旋转" },
  { name: "plus", label: "加号", color: "#8ad4ac", description: "新增与添加，动画时轻轻弹起" },
  { name: "minus", label: "减号", color: "#f4cc7b", description: "减少与收起，动画时轻轻伸缩" },
  { name: "close", label: "关闭", color: "#f3a7b4", description: "关闭与取消，动画时小幅摇摆" },
  { name: "home", label: "首页", color: "#f4b48e", description: "返回主页，动画时缓缓浮动" },
  { name: "user", label: "用户", color: "#95bff0", description: "个人资料与账号，动画时点头示意" },
  { name: "bell", label: "通知", color: "#f5ce70", description: "消息提醒，动画时摇铃提示", categories: ["social", "office"] },
  { name: "copy", label: "复制", color: "#a5c9f4", description: "拷贝内容与复制文本，动画时纸张轻轻浮动" },
  { name: "microphone", label: "麦克风", color: "#d2adeb", description: "语音输入与录音，动画时轻柔律动" },
  { name: "arrow-up", label: "上箭头", color: "#98d8b3", description: "向上移动与返回顶部，动画向上提示" },
  { name: "arrow-down", label: "下箭头", color: "#a5c9f4", description: "向下移动与展开内容，动画向下提示" },
  { name: "chevron-down", label: "下拉折角", color: "#a5c9f4", description: "用于展开菜单和折叠面板，旋转半圈表示收起", categories: ["layout"] },
  { name: "back-top", label: "回到顶部", color: "#95bff0", description: "返回页面或滚动容器顶部，back to top" },
  { name: "menu-direction", label: "切换方向", color: "#9ed6c6", description: "切换悬浮菜单的弹出方向，swap direction" },
  { name: "customer-service", label: "客服", color: "#b5a4ed", description: "耳机客服与帮助入口，customer service" },
  { name: "unlock", label: "解锁", color: "#a5b8d4", description: "打开挂锁，允许重新移动或编辑" },
  { name: "lock", label: "锁定", color: "#a5b8d4", description: "闭合的挂锁，表示按钮位置或编辑状态已锁定" },
  { name: "speaker", label: "喇叭", color: "#f5cc83", description: "扬声器与音量播放，动画时声波起伏", categories: ["video", "reading"] },
  { name: "download", label: "下载", color: "#8dd5c6", description: "保存文件到本地，动画箭头向下移动", categories: ["files"] },
  { name: "plugin", label: "插件", color: "#bda9ee", description: "扩展功能与拼图模块，动画时轻轻摇摆" },
  { name: "timer", label: "定时", color: "#f6c779", description: "计时器、开屏倒计时与广告跳过，动画时指针转动", categories: ["video"] },
  { name: "image", label: "图像", color: "#9fd5ed", description: "图片相册与照片，动画时画框浮动", categories: ["files", "art"] },
  { name: "upload", label: "上传", color: "#9ec6f1", description: "提交文件到云端，动画箭头向上移动", categories: ["files"] },
  { name: "edit", label: "编辑", color: "#f4d07d", description: "铅笔修改与填写内容，动画时模拟书写" },
  { name: "trash", label: "删除", color: "#f0a7ae", description: "垃圾桶与移除内容，动画时小幅摇摆" },
  { name: "refresh", label: "刷新", color: "#89d2c8", description: "重新加载与同步数据，动画时环形旋转" },
  { name: "heart", label: "喜欢 / 收藏", color: "#f2a2b4", description: "爱心收藏与喜欢，动画时心跳起伏", categories: ["social", "video", "shopping", "reading"] },
  { name: "folder", label: "文件夹", color: "#f3ce84", description: "目录与文件分类，动画时轻轻浮动", categories: ["files"] },
  { name: "file", label: "文件", color: "#adc9f1", description: "文档与文本内容，动画时纸张浮动", categories: ["files"] },
  { name: "check", label: "确认", color: "#91d2ab", description: "对勾完成与成功状态，动画时轻轻弹起" },
  { name: "arrow-left", label: "左箭头", color: "#b9b4ef", description: "向左返回与上一项，动画向左提示" },
  { name: "arrow-right", label: "右箭头", color: "#f4b58e", description: "向右前进与下一项，动画向右提示" },
  { name: "menu", label: "菜单", color: "#9bcfdb", description: "导航列表与更多选项，动画时轻轻伸缩" },
  { name: "thumbs-up", label: "点赞", color: "#9bd9b6", description: "赞同与好评，动画时轻轻弹起", categories: ["social", "video", "shopping", "reading"] },
  { name: "thumbs-down", label: "点踩", color: "#b3b9e9", description: "不喜欢与差评反馈，动画时轻轻向下提示", categories: ["social", "video", "shopping", "reading"] },
  { name: "play", label: "播放", color: "#94d7bb", description: "播放视频或有声小说，动画向前提示", categories: ["video", "reading"] },
  { name: "pause", label: "暂停", color: "#f5ce86", description: "暂停视频或听书，动画时轻柔律动", categories: ["video", "reading"] },
  { name: "stop", label: "停止", color: "#efaab3", description: "停止播放或录制，动画时轻轻收缩", categories: ["video", "reading"] },
  { name: "skip-forward", label: "下一集", color: "#9fc6ef", description: "跳过与下一段、下一章，动画向前提示", categories: ["video", "reading"] },
  { name: "fullscreen", label: "全屏", color: "#baaeee", description: "全屏观看与沉浸阅读，动画时轻轻放大", categories: ["video", "reading"] },
  { name: "captions", label: "字幕", color: "#9ed3e4", description: "视频字幕与文字说明，动画时轻轻浮动", categories: ["video"] },
  { name: "share", label: "分享", color: "#f0b78c", description: "分享视频、商品或小说，动画时轻轻弹起", categories: ["social", "video", "shopping", "reading"] },
  { name: "cart", label: "购物车", color: "#93cceb", description: "加入购物车与结算，动画向前移动", categories: ["shopping"] },
  { name: "shopping-bag", label: "购物袋", color: "#f2b49d", description: "商品购买与订单入口，动画时轻轻摇摆", categories: ["shopping"] },
  { name: "tag", label: "优惠标签", color: "#f0c77d", description: "折扣、促销与价格标签，动画时轻轻摇摆", categories: ["shopping"] },
  { name: "gift", label: "礼物", color: "#eea8c1", description: "赠品、礼盒与打赏，动画时轻轻弹起", categories: ["shopping", "video", "reading"] },
  { name: "credit-card", label: "支付", color: "#b9afed", description: "银行卡、付款与充值，动画时轻轻浮动", categories: ["shopping", "reading"] },
  { name: "receipt", label: "订单", color: "#a9d8c4", description: "交易小票与购买记录，动画时轻轻浮动", categories: ["shopping"] },
  { name: "truck", label: "物流", color: "#9fc9ec", description: "配送、运输与快递进度，动画向前移动", categories: ["shopping"] },
  { name: "book-open", label: "阅读", color: "#a9d5b3", description: "打开小说与书籍，动画时轻轻浮动", categories: ["reading"] },
  { name: "bookmark", label: "书签", color: "#eab1bd", description: "标记阅读位置与稍后观看，动画向下提示", categories: ["reading", "video", "social"] },
  { name: "chapters", label: "章节目录", color: "#a4c7ec", description: "小说章节与视频选集列表，动画时轻轻伸缩", categories: ["reading", "video"] },
  { name: "moon", label: "夜间模式", color: "#b7b0ec", description: "黑夜与深色主题切换、夜间阅读，动画时轻轻摇摆", categories: ["reading", "theme"] },
  { name: "sun", label: "日间模式", color: "#f5d47e", description: "白天与浅色主题切换、屏幕亮度，动画时阳光旋转", categories: ["reading", "theme"] },
  { name: "font", label: "字体设置", color: "#a3d4d8", description: "调整阅读字体与字号，动画时轻轻伸缩", categories: ["reading", "layout"] },
  { name: "eye", label: "浏览", color: "#9dcadf", description: "眼睛、显示密码、阅读量、播放量与内容预览，动画时眨眼", categories: ["reading", "video", "shopping"] },
  { name: "eye-off", label: "隐藏内容", description: "斜线眼睛，隐藏密码、账号和验证码", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "tv", label: "小电视", description: "带天线的小电视，视频轮播和选中指示点 television", color: "#334155", categories: ["video"], businessOnly: true },
  { name: "log-in", label: "登录", description: "账号登陆，进入工作台", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "award", label: "奖章", description: "评分、荣誉与奖励", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "users", label: "人群", description: "用户组、参与人数与评分人数", color: "#334155", categories: ["common", "social"], businessOnly: true },
  { name: "user-plus", label: "注册账号", description: "添加用户，创建账户", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "send", label: "发送", description: "发送消息、短信或邮箱验证码", color: "#334155", categories: ["common", "social"], businessOnly: true },
  { name: "chat", label: "聊天", description: "会话和消息 chat message", color: "#334155", categories: ["common", "social"], businessOnly: true },
  { name: "reply", label: "回复", description: "引用回复 reply", color: "#334155", categories: ["social"], businessOnly: true },
  { name: "recall", label: "撤回", description: "撤回消息 undo recall", color: "#334155", categories: ["social"], businessOnly: true },
  { name: "paperclip", label: "附件", description: "回形针和文件附件 attachment", color: "#334155", categories: ["common", "social", "files"], businessOnly: true },
  { name: "smile", label: "笑脸", description: "表情和微笑 emoji smile", color: "#334155", categories: ["social"], businessOnly: true },
  { name: "pin", label: "置顶", description: "固定会话 pin", color: "#334155", categories: ["common", "social"], businessOnly: true },
  { name: "sidebar", label: "侧栏", description: "切换侧边栏 sidebar", color: "#334155", categories: ["common", "layout"], businessOnly: true },
  { name: "ellipsis", label: "更多操作", description: "菜单和更多选项 more", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "waves", label: "波浪", description: "海浪和波纹 waves", color: "#334155", categories: ["art"], businessOnly: true },
  { name: "mail", label: "邮箱", description: "信封，邮件登录和找回密码", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "key", label: "钥匙", description: "通行密钥、验证码和密码重置", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "smartphone", label: "手机", description: "手机号登录、短信验证和移动端布局预览", color: "#334155", categories: ["common", "layout"], businessOnly: true },
  { name: "shield-check", label: "安全验证", description: "盾牌勾选，身份与托管式验证", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "circle-alert", label: "圆形提醒", description: "表单校验，圆形感叹号", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "circle-info", label: "信息圆标", description: "普通消息与说明提示 info", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "circle-x", label: "错误圆标", description: "错误消息与失败状态 error", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "triangle-alert", label: "三角提醒", description: "校验警告与错误提示", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "mountain", label: "山峰", description: "山岚工作台登录页标识", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "umbrella", label: "雨伞", description: "顺序点图验证，伞面与弯形伞柄", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "fish", label: "小鱼", description: "顺序点图验证，鱼身与尾鳍", color: "#334155", categories: ["common"], businessOnly: true },
  { name: "history", label: "历史记录", color: "#d1b9e8", description: "最近观看、阅读与浏览历史，动画时轻轻浮动", categories: ["video", "reading", "shopping"] },
  { name: "playback-speed", label: "倍速", color: "#9ccfeb", description: "播放速度与听书倍速，动画时仪表指针摆动", categories: ["video", "reading"] },
  { name: "hot", label: "热门", color: "#f5ac7e", description: "热度、热榜、爆款与热门推荐，动画时火苗轻轻跳动", categories: ["video", "shopping", "reading", "social"] },
  { name: "quality", label: "清晰度", color: "#a9bcec", description: "高清 HD 与画质选择，动画时轻柔律动", categories: ["video"] },
  { name: "danmaku", label: "弹幕", color: "#a3d7c7", description: "弹幕评论与实时互动，动画时文字向左滑动", categories: ["video", "social"] },
  { name: "picture-in-picture", label: "画中画", color: "#c1b0ed", description: "小窗播放与悬浮视频，动画时小窗口轻轻缩放", categories: ["video"] },
  { name: "repeat", label: "循环播放", color: "#92cfc8", description: "循环、重复播放与听书重播，动画时循环箭头旋转", categories: ["video", "reading"] },
  { name: "playlist", label: "播放列表", color: "#edc18f", description: "播放队列、合集与待播内容，动画时轻轻浮动", categories: ["video", "reading"] },
  { name: "mute", label: "静音", color: "#b8c3df", description: "关闭声音与取消静音入口，动画时小幅摇摆", categories: ["video", "reading"] },
  { name: "ai-chip", label: "AI 芯片", color: "#a9b9f0", description: "人工智能模型、算力与推理，动画时芯片核心闪动", categories: ["ai"] },
  { name: "neural-network", label: "神经网络", color: "#a4d4dc", description: "模型训练与知识图谱，动画时网络节点闪动", categories: ["ai"] },
  { name: "ai-chat", label: "AI 对话", color: "#b7b0ed", description: "智能助手、聊天机器人与问答，动画时轻轻浮动", categories: ["ai", "social"] },
  { name: "magic-wand", label: "智能创作", color: "#e4b6e5", description: "AI 生成、魔法工具与智能修图，动画时魔杖轻摆", categories: ["ai", "art"] },
  { name: "sparkles", label: "灵感", color: "#f1ce8a", description: "灵感推荐、提示词与生成效果，动画时星光律动", categories: ["ai", "art"] },
  { name: "comic-book", label: "漫画", color: "#efb3a1", description: "漫画封面与漫画阅读入口，动画时轻轻浮动", categories: ["comics", "reading"] },
  { name: "speech-bubble", label: "对白", color: "#a4d8bd", description: "漫画对白与评论气泡，动画时轻轻左移", categories: ["comics", "social"] },
  { name: "comic-panels", label: "漫画分镜", color: "#b9baeb", description: "分镜排版与条漫布局，动画时轻轻伸缩", categories: ["comics", "art"] },
  { name: "bookshelf", label: "书架", color: "#d7bb94", description: "收藏漫画与小说书架，动画时轻轻浮动", categories: ["comics", "reading"] },
  { name: "crown", label: "会员", color: "#f2cf7f", description: "会员专享、订阅与 VIP 权益，动画时皇冠轻摆", categories: ["comics", "reading", "video", "shopping"] },
  { name: "palette", label: "调色盘", color: "#efbe9d", description: "绘画配色、插画与色彩工具，动画时轻轻摇摆", categories: ["art"] },
  { name: "paintbrush", label: "画笔", color: "#a2cde6", description: "插画绘制、涂色与手绘创作，动画时模拟落笔", categories: ["art"] },
  { name: "pen-tool", label: "钢笔工具", color: "#b9adeb", description: "矢量路径、锚点与设计绘制，动画时笔尖轻摆", categories: ["art"] },
  { name: "layers", label: "图层", color: "#a0d5c8", description: "插画图层、叠加与素材管理，动画时轻轻浮动", categories: ["art", "layout"] },
  { name: "crop", label: "裁剪", color: "#b1c8e8", description: "图片裁切、画布尺寸与构图，动画时轻轻缩放", categories: ["art"] },
  { name: "car", label: "汽车", color: "#9ac9ec", description: "车型展示、选车与车辆信息，动画时向前移动", categories: ["automotive", "shopping"] },
  { name: "steering-wheel", label: "方向盘", color: "#b6bdd6", description: "驾驶、试驾与车辆操控，动画时小幅转向", categories: ["automotive"] },
  { name: "fuel", label: "加油", color: "#eebc94", description: "燃油、油耗与加油站，动画时轻轻摇摆", categories: ["automotive"] },
  { name: "charging", label: "充电", color: "#a2d8b5", description: "新能源电池、电量与充电站，动画时闪电明暗变化", categories: ["automotive"] },
  { name: "parking", label: "停车", color: "#a6bced", description: "停车场、车位与停车服务，动画时轻轻缩放", categories: ["automotive"] },
  { name: "priority", label: "优先级", description: "任务管理，低、普通和高优先级分别点亮一到三格", color: "#26664f", categories: ["task"], businessOnly: true },
  { name: "milestone", label: "里程碑", description: "任务管理，时间线上的菱形标记关键节点", color: "#285c4c", categories: ["task"], businessOnly: true },
  { name: "dependency", label: "前置依赖", description: "任务管理，折线箭头连接需要先后完成的两项任务", color: "#285c4c", categories: ["task"], businessOnly: true },
  { name: "blocked", label: "受阻", description: "任务管理，八边形中的横杠标记当前无法推进的任务", color: "#285c4c", categories: ["task"], businessOnly: true },
  ...componentIcons.map(icon => ({ ...icon, color: "#334155", businessOnly: true as const })),
  ...cartoonMascots.map(icon => ({ ...icon, group: "cartoon" as const, categories: ["common"] as const, color: "currentColor" })),
  ...characterIcons.map(icon => ({ ...icon, categories: ["ai"] as const, color: "currentColor" })),
  ...websiteIcons.map(icon => {
    const palette: WebsiteIconPalette = "palette" in icon ? icon.palette : websiteIconPalette;
    return { ...icon, palette, color: palette.lightOutline, group: "website" as const, categories: ["website"] as const };
  }),
] as const satisfies readonly {
  name: string; label: string; color: string; description: string;
  group?: "cartoon" | "website" | "anime" | "chibi";
  businessOnly?: boolean;
  categories?: readonly (CommonIconCategory | "common")[];
}[];

export type CommonIconName = (typeof commonIconCatalog)[number]["name"];
export type CommonIconStyle = "cartoon" | "business";
