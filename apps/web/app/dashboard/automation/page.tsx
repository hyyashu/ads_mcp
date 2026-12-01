import { getRules, isSample } from "@/lib/dashboard/api";
import { PageHeader } from "../_components/page-header";
import { RulesForm } from "./rules-form";

export const metadata = { title: "Automation rules" };

export default async function AutomationPage() {
  const { rules, autoApprovedToday, canEdit } = await getRules();
  return (
    <>
      <PageHeader
        title="Automation rules"
        description="Let small, low-risk changes apply without waiting for you. Anything outside these rules still waits in Approvals, and every automatic change is logged."
      />
      <RulesForm initial={rules} usedToday={autoApprovedToday} live={!isSample} canEdit={canEdit} />
    </>
  );
}
