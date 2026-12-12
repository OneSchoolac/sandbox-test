import {
  listApplications,
  type ApplicationFilters,
  type FormSource,
} from "@/api/services/admissionsService";
import { useDebounced } from "@/hooks/useDebounced";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

export const PAGE_SIZE = 20;

const initialForm = () => {
  const params = new URLSearchParams(window.location.search);
  const source = params.get("form_source");
  const id = params.get("form_id");
  return id && (source === "legacy" || source === "template")
    ? `${source}:${id}`
    : "all";
};

/** Admission list state (pilot D13): filters, search, page and the query. */
export function useApplicationList() {
  const [status, setStatusState] = useState("all");
  const [formKey, setFormKeyState] = useState(initialForm);
  const [fee, setFeeState] = useState("all");
  const [scheduledOn, setScheduledOnState] = useState("");
  const [query, setQueryState] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(query.trim(), 300);

  const reset =
    <T>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const [source, id] = formKey.split(":");
  const filters: ApplicationFilters = {
    status: status === "all" ? undefined : status,
    form: formKey === "all" ? undefined : { source: source as FormSource, id },
    q: q || undefined,
    scheduledOn: scheduledOn || undefined,
    fee: fee === "all" ? undefined : (fee as "paid" | "unpaid"),
  };
  const list = useQuery({
    queryKey: ["admissions", "list", page, filters],
    queryFn: () => listApplications(page, filters, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const isFiltered =
    formKey !== "all" || fee !== "all" || !!scheduledOn || !!query.trim();
  return {
    list,
    filters,
    page,
    setPage,
    status,
    setStatus: reset(setStatusState),
    formKey,
    setFormKey: reset(setFormKeyState),
    fee,
    setFee: reset(setFeeState),
    scheduledOn,
    setScheduledOn: reset(setScheduledOnState),
    query,
    setQuery: reset(setQueryState),
    isFiltered,
    clear: () => {
      setFormKeyState("all");
      setFeeState("all");
      setScheduledOnState("");
      setQueryState("");
      setPage(1);
    },
  };
}

export type ApplicationList = ReturnType<typeof useApplicationList>;
