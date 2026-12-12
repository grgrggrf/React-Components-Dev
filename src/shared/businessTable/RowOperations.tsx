import { useEffect, useState } from "react";
import { Dropdown, Modal } from "antd";
import type { FieldValue, TableRowAction, TableSource } from "./types";

export function RowOperations({ detail, edit, remove, actions, run, disabled }: {
  detail?: () => void;
  edit?: () => void;
  remove?: () => void;
  actions: TableRowAction[];
  run: (action: TableRowAction) => void;
  disabled: boolean;
}) {
  const action = actions[0];
  return <span className="bt-row-buttons">
    {detail && <button type="button" onClick={detail}>详情</button>}
    {edit && <button type="button" disabled={disabled} onClick={edit}>编辑</button>}
    {remove && <button type="button" className="bt-danger" disabled={disabled} onClick={remove}>删除</button>}
    {actions.length === 1 && <button type="button" disabled={disabled} title={action.label}
      className={action.danger ? "bt-danger" : ""} onClick={() => run(action)}>{action.label}</button>}
    {actions.length > 1 && <Dropdown trigger={["click"]} disabled={disabled} menu={{
      items: actions.map(item => ({ key: item.key, label: item.label, danger: item.danger })),
      onClick: ({ key }) => { const item = actions.find(a => a.key === key); if (item) run(item); },
    }}><button type="button" disabled={disabled}>更多 ▾</button></Dropdown>}
    {!detail && !edit && !remove && !actions.length && "—"}
  </span>;
}

export interface RevealRequest {
  id: string;
  key: string;
  label: string;
  localValue?: FieldValue;
}

export function RevealDialog({ request, load, close }: {
  request: RevealRequest;
  load?: TableSource["reveal"];
  close: () => void;
}) {
  const [value, setValue] = useState(request.localValue);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    async function read() {
      try {
        const result = await load!(request.id, request.key, controller.signal);
        if (!controller.signal.aborted) setValue(result);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void read();
    return () => controller.abort();
  }, [load, request]);
  return <Modal open title={request.label + " · " + request.id} onCancel={close} onOk={close} okText="关闭"
    cancelButtonProps={{ style: { display: "none" } }}>
    <p role="status" style={{ overflowWrap: "anywhere" }}>
      {failed ? "无法查看原文，请确认权限后重试" : value ?? "正在获取原文…"}
    </p>
  </Modal>;
}
