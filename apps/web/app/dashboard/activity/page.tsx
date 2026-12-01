import { getActivity } from "@/lib/dashboard/api";
import { PageHeader } from "../_components/page-header";
import { ActivityTable } from "./activity-table";

export const metadata = { title: "Activity" };

export default async function ActivityPage() {
  const events = await getActivity();
  return (
    <>
      <PageHeader title="Activity" description="Everything that happened in this workspace: changes requested and decided, accounts connected, rule changes and sign-ins. Tool arguments and ad data are never stored here." />
      <ActivityTable events={events} />
    </>
  );
}
