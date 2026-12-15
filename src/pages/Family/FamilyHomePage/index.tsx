import { useMe } from "@/api/hooks/useMe";
import Page from "@/components/Page";
import { GuardianHome } from "./components/GuardianHome";
import { StudentHome } from "./components/StudentHome";

/**
 * The family home (FD-G-01, FD-S-01): guardians and students land here, never
 * on the admin dashboard. Guardians get "All children"; students their day.
 */
export default function FamilyHomePage() {
  const { data: me } = useMe();
  return (
    <Page className="mx-auto w-full max-w-6xl">
      {me?.role === "guardian" ? <GuardianHome /> : <StudentHome />}
    </Page>
  );
}
