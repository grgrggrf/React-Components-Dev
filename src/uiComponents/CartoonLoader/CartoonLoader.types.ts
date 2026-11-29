import type { ReactNode } from "react";
import type { LoaderGlyphProps } from "../../shared/loader/LoaderGlyph.types";
export type { LoaderShape, LoaderStatus, LoaderStyle, ResponsiveLoaderSize } from "../../shared/loader/LoaderGlyph.types";

export interface CartoonLoaderProps extends LoaderGlyphProps {
  /** 关闭后隐藏图标，内容保持可交互。 */
  loading?: boolean;
  /** 加载时保留内容并暂时禁止操作。 */
  children?: ReactNode;
  overlayColor?: string;
}
