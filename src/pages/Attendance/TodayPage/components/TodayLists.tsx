import type { AttendanceToday } from "@/api/services/attendanceService";
import { buttonVariants } from "@/components/common/Button/utils";
import TableBody from "@/components/common/Table/TableBody";
import TableCell from "@/components/common/Table/TableCell";
import TableHead from "@/components/common/Table/TableHead";
import TableHeader from "@/components/common/Table/TableHeader";
import TableRow from "@/components/common/Table/TableRow";
import { labelOf } from "@/components/Attendance/rollCall";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount, formatPercent } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  periodText,
  rollText,
  studentName,
  subjectName,
  type NotTakenItem,
} from "../utils";
import { ListCard } from "./ListCard";

/** Narrow page (phones, tablets with the sidebar open): each row is its own
 * small card. The switch follows the page width (`@container/main`), not the
 * viewport, because the sidebar takes ~230px from 768px. */
const stackClass = "flex flex-col gap-2 px-4 @2xl/main:hidden";
const stackItemClass =
  "bg-background flex flex-col gap-1.5 rounded-lg border p-3";
/** A page at least 42rem wide: a table. */
const tableWrapClass = "hidden overflow-x-auto border-t @2xl/main:block";
const cellPad = "px-3 first:pl-5 last:pr-5";

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-muted-foreground text-sm">{children}</span>;
}

// ---------------------------------------------------------------- not taken

function TeacherCell({ item }: { item: NotTakenItem }) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  if (item.admin_only) {
    return (
      <StatusBadge tone="warning" title={t("today.notTaken.adminOnlyHint")}>
        {t("today.notTaken.adminOnly")}
      </StatusBadge>
    );
  }
  const teacher = item.teacher;
  return (
    <span>
      {teacher
        ? locale === "bn"
          ? (teacher.name_bn ?? teacher.name)
          : teacher.name
        : null}
    </span>
  );
}

function OpenLink({ item }: { item: NotTakenItem }) {
  const { t } = useTranslation("attendance");
  return (
    <Link
      to="/attendance/roll-calls/$key"
      params={{ key: item.key }}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
    >
      {t("today.notTaken.open")}
    </Link>
  );
}

export function NotTakenList({
  items,
  canOpen,
}: {
  items: AttendanceToday["not_taken"];
  /** Roll calls can be taken only on their own date (past dates: #56). */
  canOpen: boolean;
}) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  return (
    <ListCard
      title={t("today.notTaken.title")}
      description={t("today.notTaken.description")}
      count={items.length}
      tone="warning"
      empty={t("today.notTaken.empty")}
    >
      <ul className={stackClass}>
        {items.map((item) => (
          <li key={item.key} className={stackItemClass}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{labelOf(item.section, locale)}</p>
                <Muted>
                  {[
                    periodText(t, item, locale),
                    subjectName(item.subject, locale),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Muted>
              </div>
              {canOpen && <OpenLink item={item} />}
            </div>
            <TeacherCell item={item} />
          </li>
        ))}
      </ul>
      <div className={tableWrapClass}>
        <table className="w-full text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className={cellPad}>
                {t("today.columns.section")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.columns.rollCall")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.columns.subject")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.notTaken.teacher")}
              </TableHead>
              {canOpen && (
                <TableHead className={cellPad}>
                  <span className="sr-only">{t("today.notTaken.open")}</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.key}>
                <TableCell className={cn(cellPad, "font-medium")}>
                  {labelOf(item.section, locale)}
                </TableCell>
                <TableCell className={cellPad}>
                  {periodText(t, item, locale)}
                </TableCell>
                <TableCell className={cellPad}>
                  {subjectName(item.subject, locale) ?? "—"}
                </TableCell>
                <TableCell className={cellPad}>
                  <TeacherCell item={item} />
                </TableCell>
                {canOpen && (
                  <TableCell className={cn(cellPad, "text-right")}>
                    <OpenLink item={item} />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </table>
      </div>
    </ListCard>
  );
}

// ---------------------------------------------------------------- missing later

export function MissingLaterList({
  items,
}: {
  items: AttendanceToday["missing_later"];
}) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const missed = (row: AttendanceToday["missing_later"][number]) =>
    row.periods
      .map((p) =>
        [periodText(t, p, locale), subjectName(p.subject, locale)]
          .filter(Boolean)
          .join(" · ")
      )
      .join(", ");
  return (
    <ListCard
      title={t("today.missingLater.title")}
      description={t("today.missingLater.description")}
      count={items.length}
      tone="danger"
      empty={t("today.missingLater.empty")}
    >
      <ul className={stackClass}>
        {items.map((row) => (
          <li key={row.student_id} className={stackItemClass}>
            <p className="font-medium">{studentName(row, locale)}</p>
            <Muted>
              {[
                labelOf(row.section, locale),
                rollText(t, row.roll_number, locale),
              ]
                .filter(Boolean)
                .join(" · ")}
            </Muted>
            <p className="text-sm">
              <span className="text-muted-foreground">
                {t("today.missingLater.missedAt")}:{" "}
              </span>
              {missed(row)}
            </p>
          </li>
        ))}
      </ul>
      <div className={tableWrapClass}>
        <table className="w-full text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className={cellPad}>
                {t("today.columns.student")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.columns.section")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.columns.roll")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.missingLater.missedAt")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((row) => (
              <TableRow key={row.student_id}>
                <TableCell className={cn(cellPad, "font-medium")}>
                  {studentName(row, locale)}
                </TableCell>
                <TableCell className={cellPad}>
                  {labelOf(row.section, locale)}
                </TableCell>
                <TableCell className={cn(cellPad, "tabular-nums")}>
                  {row.roll_number == null
                    ? "—"
                    : formatCount(row.roll_number, locale)}
                </TableCell>
                <TableCell className={cellPad}>{missed(row)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </table>
      </div>
    </ListCard>
  );
}

// ---------------------------------------------------------------- low attendance

export function LowAttendanceList({
  items,
}: {
  items: AttendanceToday["low_attendance"];
}) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const percent = (row: AttendanceToday["low_attendance"][number]) => (
    <span className="flex flex-wrap items-center gap-2">
      <StatusBadge tone="warning">
        {formatPercent(row.percentage, 1, locale)}
      </StatusBadge>
      <Muted>
        {t("today.low.level", { level: formatPercent(row.level, 0, locale) })}
      </Muted>
    </span>
  );
  return (
    <ListCard
      title={t("today.low.title")}
      description={t("today.low.description")}
      count={items.length}
      tone="warning"
      empty={t("today.low.empty")}
    >
      <ul className={stackClass}>
        {items.map((row) => (
          <li key={row.student_id} className={stackItemClass}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{studentName(row, locale)}</p>
                <Muted>
                  {[
                    labelOf(row.section, locale),
                    rollText(t, row.roll_number, locale),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Muted>
              </div>
            </div>
            {percent(row)}
          </li>
        ))}
      </ul>
      <div className={tableWrapClass}>
        <table className="w-full text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className={cellPad}>
                {t("today.columns.student")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.columns.section")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.columns.roll")}
              </TableHead>
              <TableHead className={cellPad}>
                {t("today.columns.percentage")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((row) => (
              <TableRow key={row.student_id}>
                <TableCell className={cn(cellPad, "font-medium")}>
                  {studentName(row, locale)}
                </TableCell>
                <TableCell className={cellPad}>
                  {labelOf(row.section, locale)}
                </TableCell>
                <TableCell className={cn(cellPad, "tabular-nums")}>
                  {row.roll_number == null
                    ? "—"
                    : formatCount(row.roll_number, locale)}
                </TableCell>
                <TableCell className={cellPad}>{percent(row)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </table>
      </div>
    </ListCard>
  );
}

// ---------------------------------------------------------------- falling back

export function FallingBackList({
  items,
}: {
  items: AttendanceToday["falling_back"];
}) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  return (
    <ListCard
      title={t("today.fallingBack.title")}
      description={t("today.fallingBack.description")}
      count={items.length}
      tone="brand"
      empty={t("today.fallingBack.empty")}
    >
      <ul className="flex flex-wrap gap-2 px-4 sm:px-5">
        {items.map((section) => (
          <li key={section.id}>
            <StatusBadge tone="brand">{labelOf(section, locale)}</StatusBadge>
          </li>
        ))}
      </ul>
    </ListCard>
  );
}
