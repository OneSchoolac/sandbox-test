import type { ApplicationDocument } from "@/api/services/admissionsService";
import { IconFile, IconPhoto } from "@tabler/icons-react";
import { Panel } from "./Panel";

type DocumentsPanelProps = {
  documents: ApplicationDocument[];
  labels: Map<string, string>;
};

/** Photo and documents uploaded with the application (pilot D3). Links are
 * short-lived signed URLs; reload the page if one has expired. */
export function DocumentsPanel({ documents, labels }: DocumentsPanelProps) {
  if (!documents.length) {
    return (
      <Panel title="Photo and documents">
        <p className="text-muted-foreground text-sm">
          No files uploaded. Check the originals at the office.
        </p>
      </Panel>
    );
  }
  return (
    <Panel title="Photo and documents">
      <ul className="grid gap-3 sm:grid-cols-2">
        {documents.map((doc) => {
          const image = doc.content_type.startsWith("image/");
          const Icon = image ? IconPhoto : IconFile;
          return (
            <li key={doc.id}>
              <a
                href={doc.url}
                target="_blank"
                rel="noreferrer"
                className="hover:border-ring/50 hover:bg-ring/5 flex items-center gap-3 rounded-lg border p-3"
              >
                {image ? (
                  <img
                    src={doc.url}
                    alt=""
                    className="size-14 shrink-0 rounded-md border object-cover"
                  />
                ) : (
                  <span className="bg-muted flex size-14 shrink-0 items-center justify-center rounded-md">
                    <Icon className="text-muted-foreground size-6" />
                  </span>
                )}
                <span className="grid min-w-0">
                  <span className="truncate text-sm font-semibold">
                    {(doc.label && labels.get(doc.label)) ??
                      doc.label ??
                      doc.name}
                  </span>
                  <span className="text-muted-foreground truncate text-xs">
                    {doc.name} · {doc.size}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
