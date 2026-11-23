import type { Metadata } from "next";
import { getColleagueCalendar } from "@/lib/server/dal";
import { PageHeader } from "@/components/ui/card";
import { ColleagueCalendar } from "@/components/employee/colleague-calendar";

export const metadata: Metadata = { title: "Calendar" };

export default async function Page() {
  const data = await getColleagueCalendar();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Calendar"
        description="See who you can work with this week and next. Approved leave blocks the calendar; reasons stay private."
      />
      <ColleagueCalendar data={data} />
    </div>
  );
}
