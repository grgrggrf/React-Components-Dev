import { TreeSelect } from "antd";
import { useState } from "react";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";
function validNode(row: TreePickerItem): boolean {
  return (
    !!row &&
    typeof row.id === "string" &&
    typeof row.label === "string" &&
    (!row.children || (Array.isArray(row.children) && row.children.every(validNode)))
  );
}
export interface TreePickerItem {
  id: string;
  label: string;
  children?: TreePickerItem[];
  disabled?: boolean;
}
export interface TreePickerProps extends RecordsProps<TreePickerItem> {
  multiple?: boolean;
  cascade?: boolean;
  expand?: boolean;
  placeholder?: string;
  onChange?: (ids: string[]) => void;
}
export function TreePicker(props: TreePickerProps) {
  return <TreePickerView key={useRecordScopeKey(props)} {...props} />;
}

function TreePickerView(props: TreePickerProps) {
  const {
    multiple = true,
    cascade = true,
    expand = true,
    placeholder = "搜索部门",
    emptyText = "暂无可选节点",
  } = props;
  const [selected, set] = useState<string[]>([]);
  return (
    <Panel<TreePickerItem> {...props} emptyText={emptyText} validate={(item) => validNode(item)}>
      {({ rows }) => (
        <>
          <TreeSelect
            key={String(multiple) + cascade + expand}
            style={{ width: "100%" }}
            placeholder={placeholder}
            treeDefaultExpandAll={expand}
            showSearch={{ treeNodeFilterProp: "label" }}
            fieldNames={{ value: "id", label: "label", children: "children" }}
            treeData={[...rows]}
            multiple={multiple}
            treeCheckable={multiple && cascade}
            allowClear
            value={multiple ? selected : selected[0]}
            onChange={(value: string | string[] | undefined) => {
              const ids = Array.isArray(value) ? value : value ? [value] : [];
              set(ids);
              props.onChange?.(ids);
            }}
          />
          <small>已选择 {multiple ? selected.length : Math.min(1, selected.length)} 项</small>
        </>
      )}
    </Panel>
  );
}
