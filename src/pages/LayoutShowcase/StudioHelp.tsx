import { useState } from "react";
import { Button } from "antd";
import { CloseOutlined, ReadOutlined } from "@ant-design/icons";
import { labels, regions } from "./studioModel";
import type { Studio } from "./useStudio";
import s from "./studio.module.css";

const tips = {
  页面类型: ["从业务模板或空白页开始", "在顶部选择页面类型。每种类型的草稿和撤销记录相互独立。展开左侧组件分类可跨模板混搭，选中组件后在右侧修改内容与样式。"],
  媒体内容: ["设置片源和章节", "视频选集支持文件与 HLS，可调整默认集、目录和封面。章节阅读可改正文、配图和字号。进入预览后可以换集、翻章或切换阅读配色。"],
  数据源: ["从 Mock 过渡到接口", "先选择组件，再点「管理数据源」。新增时会按所选组件生成示例。保存后在「数据绑定」中选中它，可填写 data.items 等字段路径。编辑只读 Mock，预览和复制页按指定方式取数。"],
  事件绑定: ["让点击产生操作", "选中按钮、导航、商品等组件，在「事件绑定」中选择触发位置和动作。可定位当前页的组件、跳转地址、打开弹窗或触发项目事件。表单通过校验后提交，成功时才执行绑定动作。"],
  模板迁移: ["在其他项目中继续搭建", "导出模板会保留当前页和隐藏图层，导入后会创建副本。需要上线页面时用「复制组件」，复制结果只包含可见区域和用到的数据源。文件中请勿保存敏感资料。"],
  业务数据: ["把修改带进复制代码", "选中业务表格，点「编辑示例数据」，保存记录后再点「应用数据」。预览中的修改只在本次预览生效。指标卡、趋势图和进度各自配置，暂时不会根据表格自动重算。"],
  嵌套容器: ["把几个组件放到一起", "选中区域后点「容器」，再点或拖入组件。容器也能嵌套，可单独设置背景、横排、纵排或网格。点画布上方路径即可返回上级。"],
  调整尺寸: ["拖边框或输入像素值", "选中组件后，拖右侧、底部或右下角的方块。开启智能吸附后，接近同级尺寸或整行、半行、三分之一行时出现粉色辅助线。按住 Alt 临时关闭，Esc 取消拖动。"],
  图层管理: ["整理层级并保护内容", "在「图层」拖动条目排序或移入容器，手机上可用属性面板的前移、后移和移动到。眼睛控制显示，锁保护所在层及子项。隐藏项不参与预览和复制。"],
  添加组件: ["把头像放到页头", "把组件库里的头像拖到页头，看到蓝色插入线后松手。也可以先选「页头」，再点「头像」。手机上点选已有组件后，按住蓝色手柄移动。"],
  删除组件: ["只删除选中的组件", "点选组件后，点右上角的 × 或按 Del。误删时点顶部的撤销箭头，或按 Ctrl + Z。编辑文字时，Del 只删文字。"],
  切换布局: ["选择侧栏位置", "左侧栏和右侧栏位于页头与页脚之间。通高侧栏贯穿整页左侧。切回上下布局会保留侧栏的内容和设置。"],
  页面管理: ["新建、删除和恢复整页", "点页面名称旁的 ＋ 创建页面。选好要删除的页面，点击垃圾桶并确认。可以恢复最近删除的一页，所有类型的内置示例页均受保护。"],
  编辑预览: ["改文案、换背景、看效果", "双击文字直接改写，Enter 保存，Esc 取消。也可选中组件在属性面板改字。选中整页或区域更换背景，点预览可试用导航、搜索和轮播。"],
};
export function StudioHelp({ studio }: { studio: Studio }) {
  const [topic, setTopic] = useState<keyof typeof tips>("添加组件");
  const { config, practice, area, block } = studio;
  const avatar = config.header.items.find(b => b.kind === "avatar");
  const removed = practice?.past.some(f => f.config.header.items.some(b => b.kind === "avatar"));
  const done = avatar && practice?.future.some(f => !f.config.header.items.some(b => b.id === avatar.id));
  let step = 0;
  if (done) step = 3;
  else if (avatar) step = 1;
  else if (removed) step = 2;
  const steps = [
    ["添加头像", "把「头像」拖入页头，或先点页头再点组件库里的头像。"],
    ["删除头像", "选中刚加入页头的头像，点右上角的 × 或按 Del。"],
    ["撤销删除", "点顶部的撤销箭头，恢复刚才的头像。"],
    ["练习完成", "已恢复头像。退出练习后，将回到你原来的页面。"],
  ];
  if (!studio.help) return null;
  const [title, text] = practice ? steps[step] : tips[topic];
  return <section className={s.guide} aria-label="使用帮助">
    <div className="flex flex-wrap items-center gap-1">
      <h3 className="mr-3"><ReadOutlined />{practice ? "练习模式" : "使用帮助"}</h3>
      {practice ? <span className="text-app-secondary">{Math.min(3, step + 1)} / 3　{block ? labels[block.kind] : regions[area]}</span> :
        (Object.keys(tips) as (keyof typeof tips)[]).map(key =>
          <Button type={key === topic ? "default" : "text"} size="small" key={key} onClick={() => setTopic(key)}>{key}</Button>)}
      <Button type="text" className="ml-auto" aria-label={practice ? "退出练习" : "关闭帮助"} icon={<CloseOutlined />}
        onClick={() => studio.lesson(false)} />
    </div>
    <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg bg-app-page px-4 py-3">
      <div aria-live="polite" className="min-w-0 flex-1 basis-64"><strong>{title}</strong><p className="mt-1 text-app-secondary">{text}</p></div>
      {practice ? <Button type="primary" onClick={() => studio.lesson(false)}>{done ? "返回我的页面" : "退出练习"}</Button> :
        (topic === "添加组件" || topic === "删除组件") && <Button type="primary" onClick={() => studio.lesson(true)}>跟着练习</Button>}
    </div>
  </section>;
}
