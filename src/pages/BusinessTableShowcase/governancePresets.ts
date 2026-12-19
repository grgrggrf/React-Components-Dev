import { featureNames, type GovernanceFeatures, type TablePrincipal } from "../../shared/businessTable/governance";

export const identities: TablePrincipal[] = [
  { id: "root", name: "林岚", role: "超级管理员" },
  { id: "admin-1", name: "沈言", role: "管理员" },
  { id: "admin-2", name: "陆川", role: "管理员" },
  { id: "lead", name: "宋宁", role: "主管" },
  { id: "staff-1", name: "白露", role: "普通员工" },
  { id: "staff-2", name: "周航", role: "普通员工" },
];

export interface GovernanceOptions {
  enabled: boolean;
  userId: string;
  reminderSeconds: number;
  syncSeconds: number;
  features: GovernanceFeatures;
}
export const governanceDefaults: GovernanceOptions = {
  enabled: true, userId: "root", reminderSeconds: 60, syncSeconds: 30,
  features: Object.fromEntries(Object.keys(featureNames).map(key => [key, true])),
};
