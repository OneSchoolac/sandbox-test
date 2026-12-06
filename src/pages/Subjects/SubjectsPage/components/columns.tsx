import Button from "@/components/common/Button";
import { ProgressBar } from "@/components/ProgressBar";
import { StatusBadge } from "@/components/StatusBadge";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ACTIVE_INSTITUTES,
  groupLabels,
  levelLabels,
  typeLabels,
} from "../data";
import type { Subject } from "../type";

type ColumnActions = {
  onEdit: (code: string) => void;
  onRemove: (code: string) => void;
  onShowUsage: (code: string) => void;
};

export const getSubjectColumns = ({
  onEdit,
  onRemove,
  onShowUsage,
}: ColumnActions): ColumnDef<Subject>[] => [
  {
    accessorKey: "code",
    header: "Code",
    cell: ({ row }) => (
      <span className="text-foreground/80 font-mono text-sm">
        {row.original.code}
      </span>
    ),
  },
  {
    accessorKey: "name",
    header: "Subject",
    cell: ({ row }) => (
      <div className="flex w-44 flex-col" title={row.original.name}>
        <span className="truncate font-semibold">{row.original.name}</span>
        <span className="text-muted-foreground truncate" lang="bn">
          {row.original.nameBn}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "level",
    header: "Level",
    cell: ({ row }) => (
      <span className="text-foreground/80 whitespace-nowrap">
        {levelLabels[row.original.level]}
      </span>
    ),
  },
  {
    accessorKey: "group",
    header: "Group",
    cell: ({ row }) => (
      <span className="text-foreground/80">
        {groupLabels[row.original.group]}
      </span>
    ),
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => (
      <StatusBadge>{typeLabels[row.original.type]}</StatusBadge>
    ),
  },
  {
    accessorKey: "usedBy",
    header: "Used by",
    cell: ({ row }) => {
      const { code, name, usedBy } = row.original;
      return (
        <div className="flex w-36 items-center gap-2.5">
          <ProgressBar
            size="sm"
            className="flex-1"
            value={(usedBy / ACTIVE_INSTITUTES) * 100}
            label={`${name} usage`}
          />
          {usedBy > 0 ? (
            <Button
              variant="link"
              className="dark:text-ring h-auto w-13 justify-end p-0 font-semibold tabular-nums"
              aria-label={`${name}: used by ${usedBy} institutes`}
              onClick={() => onShowUsage(code)}
            >
              {usedBy}
            </Button>
          ) : (
            <span className="text-destructive w-13 text-right text-sm font-semibold">
              Unused
            </span>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => onEdit(row.original.code)}
        >
          <IconPencil />
          <span className="sr-only">Edit {row.original.name}</span>
        </Button>
        {row.original.usedBy === 0 && (
          <Button
            variant="outline"
            size="icon"
            className="text-destructive border-destructive/30 hover:text-destructive size-8"
            onClick={() => onRemove(row.original.code)}
          >
            <IconTrash />
            <span className="sr-only">Remove {row.original.name}</span>
          </Button>
        )}
      </div>
    ),
  },
];
