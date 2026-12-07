import type { Metadata } from "next";
import { getPeopleDirectory } from "@/lib/server/dal/people";
import { AccessDenied } from "@/components/ui/AccessDenied";
import { PeopleDirectoryPage } from "@/components/people/PeopleDirectoryPage";

export const metadata: Metadata = { title: "People" };

export default async function Page() {
  const data = await getPeopleDirectory();
  return data ? <PeopleDirectoryPage data={data} /> : <AccessDenied area="People" audience="HR" />;
}
