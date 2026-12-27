import { useClassPolicy } from "@/api/hooks/useResultPolicy";
import type { ExamChoice } from "@/api/services/resultPolicyService";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { QueryState } from "@/components/QueryState";
import { useTranslation } from "react-i18next";
import { PolicySummary } from "./PolicySummary";

/** The effective policy of one class, with where each section comes from (story 11). */
export function ClassPolicySheet({
  open,
  onOpenChange,
  instituteId,
  yearId,
  yearName,
  classId,
  className_,
  exams,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  instituteId?: string;
  yearId: string;
  yearName: string;
  classId: string;
  className_: string;
  exams: ExamChoice[];
}) {
  const { t } = useTranslation("resultPolicy");
  const query = useClassPolicy(instituteId, yearId, classId);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-xl"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">
            {t("effective.title", { name: className_, year: yearName })}
          </SheetTitle>
          <SheetDescription>{t("effective.description")}</SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-4 py-4 sm:px-6">
          <QueryState
            query={query}
            label={t("page.loadLabel")}
            loadingClassName="h-64"
          >
            {query.data && (
              <PolicySummary
                document={query.data.effective}
                sources={query.data.sources}
                exams={exams}
              />
            )}
          </QueryState>
        </div>
      </SheetContent>
    </Sheet>
  );
}
