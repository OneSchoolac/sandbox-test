import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { IconPlus } from "@tabler/icons-react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useClassStructure } from "../shared/school";
import { useDialogState } from "../shared/useDialogState";
import { ClassesDialogs } from "./components/ClassesDialogs";
import { ClassesTab } from "./components/ClassesTab";
import { SubjectsTab } from "./components/SubjectsTab";
import type { ClassesDialog, ClassesTab as Tab } from "./type";

const route = getRouteApi("/classes/");

const tabLabels: Record<Tab, string> = {
  classes: "Classes & departments",
  subjects: "Subjects",
};

// Figma A04.00 – A04.04 · Classes & Subjects.
export default function ClassesPage() {
  const { tab = "classes" } = route.useSearch();
  const { can } = useAuth();
  const canManage = can("classes_subjects:manage");
  const dialogs = useDialogState<ClassesDialog>();
  const structure = useClassStructure();

  return (
    <Page>
      <PageHeader
        title="Classes & Subjects"
        description={
          tab === "classes"
            ? "Set up departments, classes and sections, then pick the subjects you teach from the OneSchool directory."
            : "Set up departments, classes and sections, then pick subjects from the OneSchool directory or create a custom one just for your institute."
        }
        actions={
          canManage &&
          (tab === "classes" ? (
            <>
              <Button
                variant="outline"
                size="lg"
                className="px-4"
                onClick={() => dialogs.openDialog({ kind: "department" })}
              >
                <IconPlus />
                Add department
              </Button>
              <Button
                size="lg"
                className="px-4"
                disabled={!structure.hasYear}
                title={structure.hasYear ? undefined : "Set up the academic year first"}
                onClick={() => dialogs.openDialog({ kind: "class" })}
              >
                <IconPlus />
                Add class
              </Button>
            </>
          ) : (
            <>
              {/* Custom subject (A04.05) is not built yet. */}
              <Button variant="outline" size="lg" className="px-4" disabled title="Coming soon">
                <IconPlus />
                Create custom subject
              </Button>
              <Button size="lg" className="px-4" onClick={() => dialogs.openDialog({ kind: "pick" })}>
                <IconPlus />
                Pick from directory
              </Button>
            </>
          ))
        }
      />

      <nav aria-label="Classes & Subjects sections" className="flex gap-7 overflow-x-auto border-b">
        {(Object.keys(tabLabels) as Tab[]).map((key) => (
          <Link
            key={key}
            to="/classes"
            search={key === "classes" ? {} : { tab: key }}
            aria-current={key === tab ? "page" : undefined}
            className={cn(
              "text-muted-foreground hover:text-foreground -mb-px shrink-0 border-b-2 border-transparent py-3 text-sm font-semibold whitespace-nowrap outline-none focus-visible:underline",
              key === tab && "border-ring text-ring hover:text-ring"
            )}
          >
            {tabLabels[key]}
          </Link>
        ))}
      </nav>

      {tab === "classes" ? (
        <ClassesTab structure={structure} openDialog={dialogs.openDialog} canManage={canManage} />
      ) : (
        <SubjectsTab openDialog={dialogs.openDialog} canManage={canManage} />
      )}

      <ClassesDialogs state={dialogs} structure={structure} />
    </Page>
  );
}
