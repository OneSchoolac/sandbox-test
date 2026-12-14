import type { AdmissionCatalogItem } from "@/api/services/admissionsService";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDhaka } from "@/utils/dhakaTime";

/** Open, closed or waiting for its window, as parents experience the form. */
export function FormStatusBadge({ form }: { form: AdmissionCatalogItem }) {
  if (!form.available) return <StatusBadge>No longer assigned</StatusBadge>;
  if (form.accepting ?? form.is_open)
    return (
      <StatusBadge tone="success" dot>
        Open
      </StatusBadge>
    );
  if (form.is_open && form.opens_at && new Date(form.opens_at) > new Date())
    return (
      <StatusBadge tone="warning" dot>
        Opens {formatDhaka(form.opens_at)}
      </StatusBadge>
    );
  if (form.is_open && form.closes_at)
    return <StatusBadge dot>Closed {formatDhaka(form.closes_at)}</StatusBadge>;
  return <StatusBadge>Closed</StatusBadge>;
}
