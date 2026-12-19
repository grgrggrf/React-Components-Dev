import { useRef, useState } from "react";
import { Button, Modal } from "antd";
import { DownloadOutlined, UploadOutlined } from "@ant-design/icons";
import { downloadBlob } from "../../utils/downloadBlob/downloadBlob";
import { decodeTemplate, encodeTemplate, templateLimit } from "./templates";
import { pageTypes } from "./businessTemplates";
import type { Draft } from "./studioModel";
import type { Studio } from "./useStudio";

export function TemplateTools({ studio }: { studio: Studio }) {
  const chooser = useRef<HTMLInputElement>(null);
  const [pending, show] = useState<Draft>();
  async function read(file?: File) {
    if (!file) return;
    try {
      if (file.size > templateLimit) throw new Error("模板不能超过 2 MB");
      show(decodeTemplate(await file.text(), studio.book.pages));
    } catch (error) {
      void studio.notice.error(error instanceof SyntaxError ? "JSON 格式不正确" :
        error instanceof Error ? error.message : "无法读取模板");
    }
  }
  function save() {
    const file = new Blob([encodeTemplate(studio.draft)], { type: "application/json" });
    if (file.size > templateLimit) return void studio.notice.warning("模板超过 2 MB，请精简示例数据后导出。");
    downloadBlob(file, studio.draft.name + ".layout.json");
  }
  return <>
    <input hidden ref={chooser} type="file" accept=".json,application/json" onChange={e => {
      void read(e.target.files?.[0]);
      e.target.value = "";
    }} />
    <Button type="text" icon={<UploadOutlined />} onClick={() => chooser.current?.click()}>导入模板</Button>
    <Button type="text" icon={<DownloadOutlined />} onClick={save}>导出模板</Button>
    <Modal title="导入为新页面" open={!!pending} onCancel={() => show(undefined)}
      onOk={() => { if (pending) studio.addPage(pending); show(undefined); }} okText="创建副本" cancelText="取消">
      {pending && <p>将创建{pageTypes[pending.type]}「{pending.name}」，保留当前所有草稿。请先检查视频、链接和接口地址，再进入预览。</p>}
    </Modal>
  </>;
}
