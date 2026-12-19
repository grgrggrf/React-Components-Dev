import { KanbanBoard } from "../../uiComponents/KanbanBoard";
import { Studio } from "../../components/Studio";
export default function KanbanBoardShowcase() {
  return (
    <Studio
      name="KanbanBoard"
      title="拖拽看板"
      emptyText="暂无任务，创建第一个任务吧！"
      items={[
        { id: "1", title: "整理客户反馈", column: "待处理" },
        { id: "2", title: "核对数据", column: "待处理" },
        { id: "3", title: "制作样稿", column: "进行中" },
        { id: "4", title: "确认范围", column: "已完成" },
      ]}
      defaults={{ columns: "待处理,进行中,已完成", add: true }}
      controls={[
        { key: "columns", label: "分组名称（逗号分隔）" },
        { key: "add", label: "允许新建任务" },
      ]}
      render={(props) => <KanbanBoard {...props} />}
    />
  );
}
