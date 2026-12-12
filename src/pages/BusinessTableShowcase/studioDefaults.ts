import type { TableAppearance } from "../../uiComponents/BusinessTable/types";

export interface StudioSettings {
  appearance: TableAppearance;
  allowAttachments: boolean;
  maxAttachmentSizeMB?: number;
  showAttachmentColumn: boolean;
  allowColumnMove: boolean;
  animateColumnMove: boolean;
  columnMoveDuration: number;
  allowExcel: boolean;
  showName: boolean;
  showTime: boolean;
  allowColumnPinning: boolean;
  allowColumnResize: boolean;
  allowColumnVisibility: boolean;
  rememberLayout: boolean;
  rememberFilters: boolean;
}

export const defaults: StudioSettings = {
  appearance: { density: "standard", striped: false, grid: false, layout: "full", width: 85, fileButtonRadius: 8 },
  allowExcel: true, allowAttachments: true, showName: true, showTime: true,
  showAttachmentColumn: true, allowColumnMove: true, animateColumnMove: true, columnMoveDuration: 180,
  allowColumnPinning: true, allowColumnResize: true, allowColumnVisibility: true,
  rememberLayout: false, rememberFilters: false,
};
