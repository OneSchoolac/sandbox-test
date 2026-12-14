import {
  useInstituteSubjects,
  useSubjectDirectory,
} from "@/api/hooks/useSchool";
import type {
  ApiInstituteSubject,
  SubjectLevel,
} from "@/api/services/schoolService";
import { ChipGroup } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import DataTable from "@/components/DataTable";
import { DataTableSummary } from "@/components/DataTable/DataTableHeading";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { StatusBadge } from "@/components/StatusBadge";
import { IconDots, IconPencil, IconSchool, IconTrash } from "@tabler/icons-react";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import {
  passMarkOf,
  subjectGroupLabels,
  subjectLevelLabels,
} from "../../shared/school";
import { subjectTypeMeta } from "../../shared/utils";
import type { ClassesDialog } from "../type";

type LevelFilter = SubjectLevel | "all";

const levelFilters: { value: LevelFilter; label: string }[] = [
  { value: "all", label: "All levels" },
  { value: "primary", label: "Primary" },
  { value: "secondary", label: "Secondary" },
  { value: "higher_secondary", label: "Higher Secondary" },
];

const EMPTY: ApiInstituteSubject[] = [];

type SubjectsTabProps = {
  openDialog: (dialog: ClassesDialog) => void;
  canManage: boolean;
};

// Figma A04.03 · Subjects tab.
export function SubjectsTab({ openDialog, canManage }: SubjectsTabProps) {
  const subjectsQuery = useInstituteSubjects();
  const directory = useSubjectDirectory();
  const subjects = subjectsQuery.data?.items ?? EMPTY;
  const [level, setLevel] = useState<LevelFilter>("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const rows = useMemo(
    () =>
      subjects.filter(
        (subject) =>
          (level === "all" || subject.level === level) &&
          (!q ||
            subject.name_en.toLowerCase().includes(q) ||
            (subject.name_bn ?? "").includes(query.trim()) ||
            subject.code.toLowerCase().includes(q))
      ),
    [subjects, level, q, query]
  );

  const columns = useMemo<ColumnDef<ApiInstituteSubject>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Code",
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "name_en",
        header: "Subject",
        cell: ({ row }) => (
          <div className="min-w-48">
            <p className="font-semibold">
              {row.original.name_en}
              {row.original.custom && (
                <span className="text-muted-foreground ml-2 text-xs font-normal">Own subject</span>
              )}
            </p>
            {row.original.name_bn && (
              <p className="text-muted-foreground text-xs">
                {row.original.name_bn}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "level",
        header: "Level",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {subjectLevelLabels[row.original.level]}
          </span>
        ),
      },
      {
        accessorKey: "group",
        header: "Group",
        cell: ({ row }) => subjectGroupLabels[row.original.group],
      },
      {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => {
          const meta = subjectTypeMeta[row.original.type];
          return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
        },
      },
      {
        id: "classes",
        header: () => <div className="text-right">Classes</div>,
        cell: ({ row }) => (
          <div className="text-right tabular-nums">
            {row.original.class_level_ids.length}
          </div>
        ),
      },
      {
        id: "teachers",
        header: () => <div className="text-right">Teachers</div>,
        cell: ({ row }) => (
          <div
            className="text-right tabular-nums"
            title="Teachers assigned to this subject in this year’s sections"
          >
            {row.original.teacher_count || (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
        ),
      },
      {
        id: "passMark",
        header: () => <div className="text-right">Pass mark</div>,
        cell: ({ row }) => (
          <div className="text-right whitespace-nowrap tabular-nums">
            {passMarkOf(row.original)}
          </div>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) =>
          canManage && (
            <div className="flex justify-end">
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="size-8">
                    <IconDots />
                    <span className="sr-only">
                      More actions for {row.original.name_en}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 p-1.5">
                  <DropdownMenuItem
                    className="py-2"
                    onSelect={() =>
                      openDialog({
                        kind: "manageSubjectClasses",
                        subjectId: row.original.id,
                      })
                    }
                  >
                    <IconSchool />
                    Assign to classes
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="py-2"
                    onSelect={() =>
                      openDialog({
                        kind: "passMark",
                        subjectId: row.original.id,
                      })
                    }
                  >
                    <IconPencil />
                    Edit pass mark
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    className="py-2"
                    disabled={row.original.has_marks}
                    onSelect={() =>
                      openDialog({
                        kind: "removeSubject",
                        subjectId: row.original.id,
                      })
                    }
                  >
                    <IconTrash />
                    {row.original.has_marks
                      ? "Remove (marks entered)"
                      : "Remove"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ),
      },
    ],
    [canManage, openDialog]
  );

  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <QueryState query={subjectsQuery} label="subjects" loadingClassName="h-96">
      <DataTable
        table={table}
        emptyMessage={
          subjects.length
            ? "No subjects match these filters"
            : "No subjects yet. Pick the subjects you teach from the OneSchool directory."
        }
        toolbar={
          <>
            <ChipGroup
              type="single"
              aria-label="Level"
              value={level}
              onValueChange={setLevel}
              options={levelFilters}
            />
            <SearchInput
              placeholder="Name or code"
              aria-label="Search subjects"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full sm:w-64 xl:ml-auto"
            />
          </>
        }
        footer={
          <DataTableSummary>
            Showing {rows.length} of {subjects.length} subjects your institute
            uses
            {directory.data
              ? ` · ${directory.data.total} in the OneSchool directory`
              : ""}
          </DataTableSummary>
        }
      />
    </QueryState>
  );
}
