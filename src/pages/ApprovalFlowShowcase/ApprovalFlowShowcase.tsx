import { ApprovalFlow } from "../../uiComponents/ApprovalFlow";
import { Studio } from "../../components/Studio";
export default function ApprovalFlowShowcase() {
  return (
    <Studio
      name="ApprovalFlow"
      title="审批流程"
      emptyText="暂无审批记录"
      items={[
        { id: "1", name: "部门复核", people: ["李静", "林晨"], mode: "会签", passed: [] },
        { id: "2", name: "财务审批", people: ["王敏", "陈丹"], mode: "或签", passed: [] },
      ]}
      defaults={{ actor: "李静", transfer: true }}
      controls={[
        { key: "actor", label: "当前审批人" },
        { key: "transfer", label: "允许转交" },
      ]}
      render={(props) => <ApprovalFlow {...props} />}
    />
  );
}
