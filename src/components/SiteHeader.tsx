import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/api/clients/apiClient";
import { call } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import SidebarTrigger from "@/components/common/Sidebar/SidebarTrigger";
import { useMe } from "@/api/hooks/useMe";
import { useDashboardSummary } from "@/api/hooks/useSchool";
import { IconSearch } from "@tabler/icons-react";
import { formatDateIn } from "@/i18n/format";
import { useTranslation } from "react-i18next";
import { GlobalSearch } from "./Layout/GlobalSearch";
import type { ConsoleConfig, ConsoleNotification } from "./Layout/consoles/type";
import { InstituteSwitcher } from "./Layout/membership/InstituteSwitcher";
import { NotificationsMenu } from "./Layout/NotificationsMenu";
import { SessionPicker } from "./Layout/SessionPicker";
import { ModeToggle } from "./ToggleButton";

type SiteHeaderProps = Pick<ConsoleConfig, "searchPlaceholder" | "search" | "notifications" | "multiInstitute"> & {
  /** Family consoles: phones use the bottom tab bar, so no menu button and the school switcher sits in More. */
  tabBar?: boolean;
};

export function SiteHeader({ searchPlaceholder, search, multiInstitute, tabBar = false }: SiteHeaderProps) {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const placeholder = t(`search.${searchPlaceholder}`);
  const { data: summary } = useDashboardSummary(me?.role === "admin");
  const client = useQueryClient();
  const owner = useQuery({ queryKey: ["owner-notifications", me?.user.id], enabled: me?.role === "owner", queryFn: () => call<{ items: (Omit<ConsoleNotification, "time" | "tone" | "href"> & { tone: "info" | "success" | "warning" | "danger"; href: string | null; created_at: string; read_at: string | null })[] }>(apiClient.get("/platform/notifications")) });
  const read = useMutation({ mutationFn: () => call(apiClient.post("/platform/notifications/read", { ids: owner.data?.items.filter(n => !n.read_at).map(n => n.id) ?? [] })), onSuccess: () => client.invalidateQueries({ queryKey: ["owner-notifications"] }) });
  const school = useQuery({ queryKey: ["school-notifications", me?.active_membership_id], enabled: !!me && me.role !== "owner", queryFn: () => call<{ items: { id: string; text: string; tone: "info" | "success" | "warning" | "danger"; href: string | null; created_at: string; read_at: string | null }[]; unread_count: number }>(apiClient.get("/notifications")), refetchInterval: 60000 });
  const readSchool = useMutation({ mutationFn: () => call(apiClient.post("/notifications/read-all")), onSuccess: () => client.invalidateQueries({ queryKey: ["school-notifications"] }) });
  const liveNotifications: ConsoleNotification[] = [];
  if (summary?.admission_applications.waiting_review) {
    liveNotifications.push({ id: "applications", text: t("notifications.applicationsWaiting", { count: summary.admission_applications.waiting_review }), time: t("notifications.admissionQueue"), tone: "warning", href: "/applications/overview" });
  }
  if (summary?.marks_entry?.pending_subjects) {
    liveNotifications.push({ id: "marks", text: t("notifications.marksPending", { count: summary.marks_entry.pending_subjects }), time: summary.marks_entry.exam_name, tone: "brand", href: "/coming-soon?module=Result" });
  }
  if (summary?.notices_expiring) {
    liveNotifications.push({ id: "notices", text: t("notifications.noticesExpiring", { count: summary.notices_expiring }), time: t("nav.notices"), tone: "danger", href: "/notices" });
  }

  return <header className="bg-background sticky top-0 z-10 flex h-(--header-height) shrink-0 items-center gap-4 border-b px-4 md:px-10">
    {!tabBar && <SidebarTrigger className="-ml-1 md:hidden" />}
    {search ? <GlobalSearch placeholder={placeholder} search={search} /> : <Button variant="outline" className="bg-muted/50 text-muted-foreground h-10 w-full max-w-105 min-w-0 shrink justify-start gap-2.5 px-3 font-normal shadow-none [&_svg]:size-4.5"><IconSearch /><span className="flex-1 truncate text-left">{placeholder}</span><kbd className="bg-background hidden rounded-md border px-1.5 text-xs sm:inline">⌘K</kbd></Button>}
    <div className="flex-1" />
    {(me?.role === "admin" || me?.role === "staff") && <SessionPicker />}
    <p className="text-muted-foreground hidden text-sm whitespace-nowrap xl:block">{formatDateIn(new Date(), "EEEE, d MMM yyyy")}</p>
    <ModeToggle />
    {me?.role === "owner" ? <NotificationsMenu items={(owner.data?.items ?? []).map(n => ({ ...n, tone: n.tone === "info" ? "brand" : n.tone, href: n.href?.startsWith("/") && !n.href.startsWith("//") ? n.href : undefined, time: new Date(n.created_at).toLocaleString() }))} unreadCount={owner.data?.items.filter(n => !n.read_at).length ?? 0} onMarkRead={() => read.mutate()} busy={read.isPending} error={owner.isError || read.isError} loading={owner.isPending} /> : <NotificationsMenu items={(school.data?.items ?? []).map(n => ({ id: n.id, text: n.text, tone: n.tone === "info" ? "brand" : n.tone, href: n.href?.startsWith("/") && !n.href.startsWith("//") ? n.href : undefined, time: new Date(n.created_at).toLocaleString() }))} unreadCount={school.data?.unread_count ?? 0} onMarkRead={() => readSchool.mutate()} busy={readSchool.isPending} error={school.isError || readSchool.isError} loading={school.isPending} />}
    {multiInstitute && <div className={tabBar ? "hidden md:contents" : "contents"}><InstituteSwitcher /></div>}
  </header>;
}
