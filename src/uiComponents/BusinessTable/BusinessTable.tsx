import { TableWorkspace } from "../../shared/businessTable/TableWorkspace";
import type { BusinessTableProps } from "../../shared/businessTable/types";
import AntRows from "./AntRows";

export function BusinessTable(props: BusinessTableProps) {
  return <TableWorkspace {...props} Renderer={AntRows} />;
}
