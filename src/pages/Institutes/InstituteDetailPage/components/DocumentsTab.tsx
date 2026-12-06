import {
  platformKeys,
  useInstituteDocuments,
  usePlatformMutation,
} from "@/api/hooks/usePlatform";
import * as api from "@/api/services/platformService";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import DataTable from "@/components/DataTable";
import { DataTableHeading } from "@/components/DataTable/DataTableHeading";
import { QueryState } from "@/components/QueryState";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass, type Tone } from "@/lib/tones";
import {
  IconCheck,
  IconDots,
  IconDownload,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import type { Institute } from "../../InstitutesPage/type";
import { formatDate } from "../../shared/store";
import { RejectDocumentDialog, UploadDocumentDialog } from "./DocumentDialogs";

const statusTone: Record<api.ApiDocument["status"], Tone> = {
  verified: "success",
  expiring: "warning",
  pending: "warning",
  rejected: "danger",
};

const categoryLabels: Record<string, string> = {
  registration: "Registration",
  legal: "Legal",
  tax: "Tax",
  agreement: "Agreement",
  financial: "Financial",
  other: "Other",
};

function useDocumentActions(instituteId: string) {
  const invalidate = () => [
    platformKeys.documents(instituteId),
    platformKeys.instituteKpis,
  ];
  const verify = usePlatformMutation({
    mutationFn: (doc: api.ApiDocument) =>
      api.reviewDocument(instituteId, doc.id, { status: "verified" }),
    invalidate,
    success: (_, doc) => `${doc.name} verified`,
  });
  const remove = usePlatformMutation({
    mutationFn: (doc: api.ApiDocument) => api.archiveDocument(instituteId, doc.id),
    invalidate,
    success: (_, doc) => `${doc.name} removed from the list`,
  });
  return { verify, remove };
}

// Figma 01.1.11 · Documents.
export function DocumentsTab({ institute }: { institute: Institute }) {
  const query = useInstituteDocuments(institute.id);
  const documents = useMemo(() => query.data ?? [], [query.data]);
  const { verify, remove } = useDocumentActions(institute.id);
  const [uploading, setUploading] = useState(false);
  const [rejecting, setRejecting] = useState<api.ApiDocument>();

  const columns = useMemo<ColumnDef<api.ApiDocument>[]>(
    () => [
      {
        accessorKey: "category",
        header: "Type",
        cell: ({ row }) => (
          <span className="text-sm">
            {categoryLabels[row.original.category] ?? row.original.category}
          </span>
        ),
      },
      {
        accessorKey: "name",
        header: "Document",
        cell: ({ row }) => <span className="min-w-56">{row.original.name}</span>,
      },
      {
        accessorKey: "uploaded",
        header: "Uploaded",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatDate(row.original.uploaded)}
          </span>
        ),
      },
      {
        accessorKey: "expires",
        header: "Expires",
        cell: ({ row }) =>
          row.original.expires ? (
            <StatusBadge className="rounded-md">
              {formatDate(row.original.expires)}
            </StatusBadge>
          ) : (
            <span className="text-muted-foreground">No expiry</span>
          ),
      },
      {
        accessorKey: "size",
        header: () => <div className="text-right">Size</div>,
        cell: ({ row }) => (
          <div className="text-right font-semibold whitespace-nowrap">
            {row.original.size}
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge
            tone={statusTone[row.original.status]}
            title={row.original.review_note ?? undefined}
          >
            {row.original.status_label}
          </StatusBadge>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="flex justify-end gap-1">
              <Button asChild variant="ghost" size="icon" className="size-8">
                {/* Signed link, valid for a few minutes (docs/adr/0005). */}
                <a href={doc.file.url} target="_blank" rel="noreferrer">
                  <IconDownload />
                  <span className="sr-only">Download {doc.name}</span>
                </a>
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="size-8">
                    <IconDots />
                    <span className="sr-only">More actions for {doc.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {doc.status === "pending" && (
                    <>
                      <DropdownMenuItem onSelect={() => verify.mutate(doc)}>
                        <IconCheck />
                        Verify
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setRejecting(doc)}>
                        <IconX />
                        Reject…
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => remove.mutate(doc)}
                  >
                    <IconTrash />
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [verify, remove]
  );

  const table = useReactTable({
    data: documents,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const pending = documents.filter((doc) => doc.status === "pending");
  const stats = [
    {
      label: "Documents on file",
      value: documents.length,
      hint: `${new Set(documents.map((doc) => doc.category)).size} categories`,
    },
    {
      label: "Verified",
      value: documents.filter((doc) => doc.status === "verified").length,
      hint: "No action needed",
      tone: "success" as const,
    },
    {
      label: "Pending review",
      value: pending.length,
      hint: pending.length
        ? `Oldest from ${formatDate(pending.at(-1)?.uploaded)}`
        : "Nothing to review",
    },
    {
      label: "Expiring soon",
      value: documents.filter((doc) => doc.status === "expiring").length,
      hint: "Within 60 days",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={
              <span
                className={stat.tone ? toneTextClass[stat.tone] : undefined}
              >
                {stat.value}
              </span>
            }
            hint={stat.hint}
          />
        ))}
      </div>
      <QueryState query={query} label="documents" loadingClassName="h-64">
        <DataTable
          table={table}
          emptyMessage="No documents yet. Upload the EIIN certificate, trade license and signed agreement."
          toolbar={
            <>
              <DataTableHeading
                title="Documents"
                description="Certificates, licenses and signed agreements on file for this institute"
              />
              <Button size="lg" className="px-4" onClick={() => setUploading(true)}>
                <IconPlus />
                Upload document
              </Button>
            </>
          }
        />
      </QueryState>
      {uploading && (
        <UploadDocumentDialog
          instituteId={institute.id}
          open={uploading}
          onOpenChange={setUploading}
        />
      )}
      {rejecting && (
        <RejectDocumentDialog
          instituteId={institute.id}
          document={rejecting}
          open={!!rejecting}
          onOpenChange={(open) => !open && setRejecting(undefined)}
        />
      )}
    </div>
  );
}
