/** 组件入口及常用操作。图形统一使用 24 × 24 坐标，颜色和线宽由 IconGlyph 控制。 */
export const componentIcons = [
  {
    name: "languages", label: "多语言翻译", description: "语言切换、翻译、国际化 language translate i18n",
    categories: ["common", "office"],
    path: "M3 5h12M9 2v3m3 0c-.5 6-4.5 10-10 13m3-9c1.5 3 3 4.5 6 6m1 6 5-12 5 12m-8-4h6",
  },
  {
    name: "swap", label: "双向交换", description: "交换语言、切换方向 swap",
    categories: ["common"],
    path: "M3 7h17l-4-4m5 14H4l4 4",
  },
  {
    name: "qr-code", label: "二维码", description: "扫码登录、应用下载和分享 QR code",
    categories: ["common", "social"],
    path: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM6.5 6.5h.1m10.9 0h.1m-11.1 11h.1M14 14h3v3h4m-7 0v4h3m4-7v.1M21 21h-.1",
  },
  {
    name: "scan-line", label: "扫一扫", description: "扫描二维码、核销 scan",
    categories: ["common"],
    path: "M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3m0 8v3q0 2-2 2h-3m-8 0H5q-2 0-2-2v-3M3 12h18",
  },
  {
    name: "wifi-off", label: "网络断开", description: "断网、离线 offline wifi",
    categories: ["common"],
    path: "M3 3l18 18M2 9q2-2 5-3m4.5-1q6 0 10.5 4M5 12q2-2 5-2.5m6 .5l3 2M8 15q4-3 8 0m-4 4h.1",
  },
  // 个人资料与字段权限
  {
    name: "profile-card", label: "个人信息卡", description: "个人资料、会员名片、用户信息 user profile card",
    categories: ["social", "common"],
    path: "M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM10.5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5 16q.5-2.5 3.5-2.5T12 16m2-6h5m-5 4h4",
  },
  {
    name: "globe", label: "公开", description: "全球、公开可见、所有人 globe",
    categories: ["social", "common"],
    path: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM2.5 12h19M12 2.5q-8 9.5 0 19 8-9.5 0-19Z",
  },
  {
    name: "mutual", label: "互相关注", description: "双向、互关、好友 mutual follow",
    categories: ["social"],
    path: "M3 8h17l-4-4m5 12H4l4 4",
  },
  {
    name: "school", label: "学校", description: "毕业帽、院校、教育信息 school",
    categories: ["social", "office"],
    path: "m1.5 9 10.5-5 10.5 5L12 14ZM6 11.5V17q6 5 12 0v-5.5M22 10v6",
  },
  {
    name: "report", label: "举报", description: "旗帜、举报用户或内容 report",
    categories: ["social"],
    path: "M5 22V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0",
  },
  // 文件处理与媒体
  {
    name: "zoom-in", label: "放大", description: "图片查看器放大、画布缩放 zoom in",
    categories: ["files", "art"],
    path: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5M7.5 10.5h6m-3-3v6",
  },
  {
    name: "zoom-out", label: "缩小", description: "图片查看器缩小、画布缩放 zoom out",
    categories: ["files", "art"],
    path: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5M7.5 10.5h6",
  },
  {
    name: "rotate-right", label: "顺时针旋转", description: "旋转图片和调整方向 rotate",
    categories: ["files", "art"],
    path: "M20 3v6h-6M20 9a8.5 8.5 0 1 0 0 6",
  },
  {
    name: "save", label: "保存", description: "保存草稿、表格和日程 save draft",
    categories: ["common", "files", "office"],
    path: "M3 3h13l5 5v13H3ZM8 3v6h7V3M7 21v-7h10v7",
  },
  {
    name: "file-search", label: "文件预览", description: "文档查看、附件预览和文件查找 file preview",
    categories: ["files"],
    path: "M11 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8l5 5v1M12 3v6h6M7 13h2m-2 4h1M20 15.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Zm-1.3 3.2L22 22",
  },
  {
    name: "file-text", label: "文档详情", description: "业务详情、文章和文件内容 file text detail",
    categories: ["files", "data"],
    path: "M5 3h9l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1ZM13 3v6h6M9 13h6m-6 4h4",
  },
  {
    name: "file-image", label: "图片文件", description: "上传图片、素材文件和图像资源",
    categories: ["files", "art"],
    path: "M5 3h9l5 5v13H5ZM13 3v6h6M5 18l5-5 4 4 2-2 3 3M9 9h.2",
  },
  {
    name: "image-compress", label: "图片压缩", description: "缩小图片尺寸、优化文件体积 compress",
    categories: ["files", "art"],
    path: "M9 3v6H3m0-6 6 6m6-6v6h6m0-6-6 6M3 15h6v6m-6 0 6-6m12 0h-6v6m6 0-6-6",
  },
  {
    name: "external-link", label: "外部链接", description: "新窗口打开、查看原图和跳转详情 external link",
    categories: ["common", "files"],
    path: "M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M14 3h7v7M10 14 21 3",
  },
  {
    name: "play-circle", label: "圆形播放", description: "走马灯自动播放、音视频和试听",
    categories: ["video", "reading"],
    path: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM10 8l6 4-6 4Z",
  },
  {
    name: "play-square", label: "视频封面", description: "浏览历史视频占位和播放器封面",
    categories: ["video"],
    path: "M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM10 9l5 3-5 3Z",
  },
  {
    name: "watermark", label: "水印", description: "文档签章、印章和防复制标记 stamp",
    categories: ["files", "art"],
    path: "M5 17v-2a3 3 0 0 1 3-3h1L8 7a4 4 0 1 1 8 0l-1 5h1a3 3 0 0 1 3 3v2ZM4 21h16",
  },

  // 导航、预览与反馈
  {
    name: "tabs", label: "多标签栏", description: "浏览器页签和标签页切换 tab",
    categories: ["layout"],
    path: "M3 9V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v4h9v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM16 5h4M7 13h10m-10 4h5",
  },
  {
    name: "layout", label: "页面布局", description: "布局编辑器、页面分区和仪表盘 layout",
    categories: ["layout"],
    path: "M3 4h18v16H3ZM3 9h18M9 9v11m0-5h12",
  },
  {
    name: "pagination", label: "分页", description: "页码、翻页和上一页下一页 pagination",
    categories: ["layout"],
    path: "m5 9-3 3 3 3m14-6 3 3-3 3M9 6h6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm2 5 1-1v4",
  },
  {
    name: "scrollbar", label: "滚动条", description: "滚动区域、轨道和垂直滑块 scroll",
    categories: ["layout"],
    path: "M4 5h9M4 10h6M4 15h9M4 20h5M19 3v4m0 9v5m-2-12a2 2 0 0 1 4 0v5a2 2 0 0 1-4 0Z",
  },
  {
    name: "carousel", label: "走马灯", description: "图片轮播、切换横幅和幻灯片 slider",
    categories: ["layout", "video"],
    path: "M8 4h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM2 7v8M22 7v8M10 21h4",
  },
  {
    name: "chevron-left", label: "向左折角", description: "上一页、上一张、返回 left",
    categories: ["layout", "common"],
    path: "m15 5-7 7 7 7",
  },
  {
    name: "chevron-right", label: "向右折角", description: "下一页、下一张、进入详情 right",
    categories: ["layout", "common"],
    path: "m9 5 7 7-7 7",
  },
  {
    name: "chevron-up", label: "向上折角", description: "折叠菜单、收起选项 up",
    categories: ["layout", "common"],
    path: "m5 15 7-7 7 7",
  },
  {
    name: "floating-button", label: "悬浮按钮", description: "悬浮快捷操作和展开菜单 floating action button",
    categories: ["layout", "common"],
    path: "M19 9V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M22 16a6 6 0 1 1-12 0 6 6 0 1 1 12 0Zm-6-2.5v5M13.5 16h5",
  },
  {
    name: "skeleton", label: "骨架屏", description: "加载占位、列表和头像骨架 skeleton",
    categories: ["layout", "common"],
    path: "M9 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM13 5h8m-8 4h5M3 14h18v6H3Z",
  },
  {
    name: "progress", label: "进度条", description: "任务执行、上传进度与缓冲状态 progress",
    categories: ["task", "common"],
    path: "M6 8h12a4 4 0 0 1 0 8H6a4 4 0 0 1 0-8ZM6 12h7",
  },
  {
    name: "circle-check", label: "成功圆标", description: "审批通过、完成提交和成功状态 success",
    categories: ["common", "task"],
    path: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7.5 12l3 3 6-6",
  },
  {
    name: "circle-help", label: "帮助", description: "问号、使用说明与常见问题 help",
    categories: ["common"],
    path: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3h.1",
  },
  {
    name: "apps", label: "应用网格", description: "浏览历史网页、功能模块和应用入口 grid",
    categories: ["layout"],
    path: "M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z",
  },

  // 表单、表格与数据分析
  {
    name: "radar-chart", label: "雷达图", description: "多维指标对比 radar chart",
    categories: ["data"],
    path: "M12 2 22 9l-4 12H6L2 9ZM12 7l5 4-2 6-6-2-2-5ZM12 2v5M2 9l5 1M6 21l3-6m9 6-3-4m7-8-5 2",
  },
  {
    name: "area-chart", label: "面积图", description: "区间趋势和面积统计 area chart",
    categories: ["data"],
    path: "M3 4v16h18M3 16l6-9 5 5 7-8v16M3 17l7-4 5 3 6-3",
  },
  {
    name: "table", label: "业务表格", description: "管理表格、列表行列和数据网格 table",
    categories: ["data", "office"],
    path: "M3 4h18v16H3ZM3 9h18M3 14.5h18M9 9v11m6-11v11",
  },
  {
    name: "worksheet", label: "工作表", description: "电子表格、单元格编辑、Excel 导入导出 spreadsheet WorksheetTable",
    categories: ["data", "office", "files"],
    path: "M10 20H3V4h18v5M3 9h18M3 14h7M9 4v16m4-2 6.5-6.5 2 2L15 20l-3 1Z",
  },
  {
    name: "form", label: "动态表单", description: "表单字段、填写申请和资料登记 form",
    categories: ["office"],
    path: "M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM8 7h8m-8 4h8m-8 4 1.5 1.5 3-3M15 16h1",
  },
  {
    name: "filter", label: "筛选", description: "条件查询、高级筛选器和过滤漏斗 filter",
    categories: ["data", "common"],
    path: "M3 4h18v2l-7 8v5l-4 2v-7L3 6Z",
  },
  {
    name: "tree", label: "树形选择", description: "树形选择器、部门层级和父子节点 hierarchy",
    categories: ["data", "office"],
    path: "M3 3h6v5H3ZM6 8v10h7M6 11h7m0-2h8v4h-8Zm0 7h8v4h-8Z",
  },
  {
    name: "trend", label: "统计趋势", description: "数据统计卡片、折线图和指标增长 trend line chart",
    categories: ["data"],
    path: "M3 4v16h18M6 15l5-5 3 3 7-8m-6 0h6v6",
  },
  {
    name: "bar-chart", label: "柱状图", description: "通用图表、对比统计与数据可视化 bar chart",
    categories: ["data"],
    path: "M3 21h18M5 17v-6h3v6Zm6 0V3h3v14Zm6 0V7h3v10Z",
  },
  {
    name: "pie-chart", label: "饼图", description: "占比分析、扇形图与数据分布 pie chart",
    categories: ["data"],
    path: "M10 3a9 9 0 1 0 11 11H10ZM14 2v8h8a9 9 0 0 0-8-8Z",
  },
  {
    name: "dashboard", label: "仪表盘", description: "数据看板、绩效指标与概览 dashboard",
    categories: ["data"],
    path: "M3 18a10 10 0 1 1 18 0ZM12 15l5-6M5 12h1m12 0h1M12 5v2M7 8l1 1",
  },
  {
    name: "ranking", label: "排名榜", description: "排行、名次、前三名和领奖台 podium",
    categories: ["data", "social"],
    path: "M3 20v-8h6V8h6v6h6v6H3ZM9 12v8m6-6v6M11 4l1-1v2",
  },
  {
    name: "database", label: "数据库", description: "数据源、记录存储与接口绑定 database",
    categories: ["data", "office"],
    path: "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0ZM4 6v12a8 3 0 0 0 16 0V6M4 12c0 4 16 4 16 0",
  },

  // 交易与协作办公
  {
    name: "transfer", label: "转交", description: "转交审批、指派成员和转派任务",
    categories: ["office", "task"],
    path: "M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M15 10h7m-3-3 3 3-3 3",
  },
  {
    name: "sku", label: "商品规格", description: "商品规格选择器、款式、属性组合 SKU",
    categories: ["shopping"],
    path: "M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v4",
  },
  {
    name: "calendar", label: "日历与日程", description: "日期、日程安排、预约和会议 calendar",
    categories: ["office", "task"],
    path: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 3v4m8-4v4M3 10h18M8 14h.2m4 0h.2m4 0h.2M8 17.5h.2m4 0h.2",
  },
  {
    name: "kanban", label: "拖拽看板", description: "任务列、待办、进行中和已完成 kanban board",
    categories: ["office", "task"],
    path: "M3 4h18v16H3ZM7.5 8v7M12 8v3m4.5-3v9",
  },
  {
    name: "approval", label: "审批流程", description: "审批单、审核、确认通过和签核 approval",
    categories: ["office", "task"],
    path: "M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9ZM8 14l3 3 5-6",
  },
  {
    name: "printer", label: "打印机", description: "打印预览、单据和纸质报表 print",
    categories: ["office", "files"],
    path: "M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6Zm11-3h1",
  },
  {
    name: "drag-handle", label: "拖动手柄", description: "拖拽排序、移动卡片和调整顺序 drag holder",
    categories: ["office", "layout"],
    path: "M9 5h.3M15 5h.3M9 12h.3M15 12h.3M9 19h.3M15 19h.3",
  },
  {
    name: "id-card", label: "资料卡", description: "成员信息、联系人与身份名片 profile",
    categories: ["social", "office"],
    path: "M3 5h18v14H3ZM10.5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5.5 16a3 3 0 0 1 6 0M14 10h4m-4 4h3",
  },
  {
    name: "map-pin", label: "位置", description: "地点标记、地址和地图定位 location",
    categories: ["common", "shopping"],
    path: "M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  },
  {
    name: "compass", label: "指南针", description: "探索、方向和站点导航 compass",
    categories: ["layout"],
    path: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM17 7l-3 7-7 3 3-7Z",
  },

  // 布局编辑与设备预览
  {
    name: "desktop", label: "电脑", description: "桌面端、显示器和 PC 布局预览 desktop",
    categories: ["layout"],
    path: "M3 4h18v13H3ZM12 17v4m-5 0h10",
  },
  {
    name: "tablet", label: "平板", description: "平板电脑和中等屏幕布局预览 tablet",
    categories: ["layout"],
    path: "M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18h2",
  },
  {
    name: "align-left", label: "左对齐", description: "文字段落和内容靠左排列",
    categories: ["layout", "art"],
    path: "M3 5h18M3 10h11M3 15h18M3 20h9",
  },
  {
    name: "align-center", label: "居中对齐", description: "文字段落和内容水平居中排列",
    categories: ["layout", "art"],
    path: "M3 5h18M7 10h10M3 15h18M8 20h8",
  },
  {
    name: "align-right", label: "右对齐", description: "文字段落和内容靠右排列",
    categories: ["layout", "art"],
    path: "M3 5h18M10 10h11M3 15h18M12 20h9",
  },
  {
    name: "resize-width", label: "调整宽度", description: "横向伸缩、组件宽度和列宽 width",
    categories: ["layout"],
    path: "M2 5v14M22 5v14M6 12h12M9 9l-3 3 3 3m6-6 3 3-3 3",
  },
  {
    name: "resize-height", label: "调整高度", description: "纵向伸缩、组件高度和行高 height",
    categories: ["layout"],
    path: "M5 2h14M5 22h14M12 6v12M9 9l3-3 3 3m-6 6 3 3 3-3",
  },
  {
    name: "align-top", label: "顶部对齐", description: "顶边、上边框和置顶布局",
    categories: ["layout"],
    path: "M3 3h18M6 7h4v14H6ZM14 7h4v9h-4Z",
  },
  {
    name: "divider", label: "分割线", description: "区块间隔和水平分隔线 separator",
    categories: ["layout"],
    path: "M3 12h18",
  },
  {
    name: "locate", label: "定位到元素", description: "焦点、瞄准与定位当前选区 aim",
    categories: ["layout"],
    path: "M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM12 2v5m0 10v5M2 12h5m10 0h5M12 12h.1",
  },
  {
    name: "sliders", label: "参数调节", description: "筛选面板、布局属性与滑杆控制 sliders",
    categories: ["layout", "common"],
    path: "M3 6h4m4 0h10M3 12h11m4 0h3M3 18h6m4 0h8M7 4h4v4H7Zm7 6h4v4h-4Zm-5 6h4v4H9Z",
  },
  {
    name: "undo", label: "撤销", description: "撤销编辑、回退上一步 undo",
    categories: ["layout", "common"],
    path: "m8 4-5 5 5 5M3 9h12a6 6 0 0 1 0 12h-4",
  },
  {
    name: "redo", label: "重做", description: "恢复编辑、前进一步 redo",
    categories: ["layout", "common"],
    path: "m16 4 5 5-5 5m5-5H9a6 6 0 0 0 0 12h4",
  },
  {
    name: "code", label: "代码", description: "组件源码、复制 TSX 和代码片段 code",
    categories: ["layout", "common"],
    path: "m7 7-5 5 5 5m10-10 5 5-5 5M14 3l-4 18",
  },
  {
    name: "tools", label: "工具", description: "工具函数、开发辅助和维护扳手 tools",
    categories: ["common"],
    path: "M14 3a6 6 0 0 0-5 8L3 17a2.8 2.8 0 0 0 4 4l6-6a6 6 0 0 0 8-7l-4 4-5-5 4-4Z",
  },
] as const;
