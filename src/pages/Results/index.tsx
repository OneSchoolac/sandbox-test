import { useAuth } from "@/hooks/useAuth";
import ClassTeacherResultsPage from "./ClassTeacherResultsPage";
import FamilyResultsPage from "./FamilyResultsPage";
import ResultsHubPage from "./ResultsHubPage";

/** `/results` for every role (PRD 08 P3): admins' hub, class teachers' sections, families' results. */
export default function ResultsPage() {
  const { me, can } = useAuth();
  if (can("results:publish")) return <ResultsHubPage />;
  if (me?.role === "guardian" || me?.role === "student")
    return <FamilyResultsPage />;
  return <ClassTeacherResultsPage />;
}
