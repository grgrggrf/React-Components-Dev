import type { CommonIconName, CommonIconStyle, WebsiteIconPalette } from "./commonIconCatalog";

export type PriorityLevel = "low" | "normal" | "high";

/** 按屏幕宽度分别设置图标尺寸；缺省的尺寸沿用较小屏幕。 */
export interface ResponsiveIconSize {
  mobile: number;
  tablet?: number;
  desktop?: number;
}

export interface CommonIconProps {
  /** 图标名称，如 search 搜索、settings 设置。 */
  name: CommonIconName;
  /** priority 的点亮档位，默认 normal（两格）。 */
  level?: PriorityLevel;
  /** business 为商务线条，cartoon 为卡通彩色，默认商务。 */
  visualStyle?: CommonIconStyle;
  /** 像素尺寸或三端尺寸配置，默认 24。 */
  size?: number | ResponsiveIconSize;
  /** 主色；不传时商务继承文字颜色，卡通使用目录中的配色。 */
  color?: string;
  /** 图标底色；省略时透明。 */
  backgroundColor?: string;
  /** 网站标识的浅色与深色配色，可只覆盖部分颜色，默认跟随页面 color-scheme。 */
  websitePalette?: Partial<WebsiteIconPalette>;
  /** 卡通图标的描边和表情颜色。 */
  outlineColor?: string;
  /** 统一描边宽度，使用 SVG 坐标单位；0 隐藏描边。不传时保留原始的不同线宽。 */
  strokeWidth?: number;
  /** 开启后描边宽度按屏幕像素保持不变，不随图标尺寸、响应式缩放或动画缩放改变。 */
  nonScalingStroke?: boolean;
  /** false 显示未选中外观，仅改变样式，不禁用父级按钮。 */
  selected?: boolean;
  /** 未选中时的透明度，范围 0–1。动漫与 Q 版使用专属立绘，默认 1，其余默认 0.4。 */
  unselectedOpacity?: number;
  /** 是否播放该图标的动画，默认不播放；遵循系统减少动画设置。 */
  animated?: boolean;
  /** 独立使用时提供图标含义；不传时作为装饰图标，不重复朗读按钮文字。 */
  label?: string;
  className?: string;
}
