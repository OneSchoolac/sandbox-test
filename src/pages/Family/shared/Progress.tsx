import type { Milestone, StudentOverview } from "@/api/services/familyService";
import ChartContainer from "@/components/common/Chart/ChartContainer";
import type { ChartConfig } from "@/components/common/Chart/type";
import { useDelight } from "@/components/delight/useDelight";
import { Mascot } from "@/components/Mascot";
import { useContent } from "@/i18n/content";
import { formatCount, formatGpa, localizedDigits } from "@/i18n/format";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { useMe } from "@/api/hooks/useMe";
import {
  IconArrowDownRight,
  IconArrowUpRight,
  IconChartLine,
  IconStar,
} from "@tabler/icons-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Section } from "./Section";

const chartConfig = {
  score: { label: "Score", color: "var(--color-chart-1)" },
} satisfies ChartConfig;

const sparkConfig = {
  percentage: { label: "%", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

const num = (v: number | string | null) => (v === null ? null : Number(v));

/** Signed points: "+6" / "−4", digits in the reader's language. */
const signed = (v: number) =>
  localizedDigits(`${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(0)}`);

/** Pip when there is no published result yet (empty state, FD-S-…). */
function EmptyProgress() {
  const { t } = useTranslation("family");
  const delight = useDelight();
  return (
    <div className="flex items-center gap-3">
      {delight.playful && delight.level >= 2 && (
        <Mascot pose="wave" size="sm" />
      )}
      <p className="text-muted-foreground text-sm">{t("progress.empty")}</p>
    </div>
  );
}

/**
 * Own progress (FD-S-06…08, FD-G-15): GPA (else percentage) across published
 * exams, a sparkline per subject, strongest and focus against the student's
 * own average. Never compared with other students. A decline is a muted
 * arrow with no copy.
 */
export function ProgressSection({ data }: { data: StudentOverview }) {
  const { t } = useTranslation("family");
  const pick = useContent();
  const { data: me } = useMe();
  const progress = data.progress;
  const useGpa = !!progress?.exams.every((e) => e.gpa !== null);
  const points = useMemo(
    () =>
      (progress?.exams ?? []).map((e, i) => ({
        i: i + 1,
        exam: pick(e.name, e.name_bn),
        score: useGpa ? num(e.gpa) : e.percentage,
      })),
    [progress, useGpa, pick]
  );
  const title =
    me?.role === "guardian" ? t("progress.theirs") : t("progress.mine");
  if (!progress) {
    return (
      <Section id="ov-progress" icon={IconChartLine} title={title}>
        <EmptyProgress />
      </Section>
    );
  }
  const latest = points.at(-1)?.score ?? null;
  const byId = new Map(progress.subjects.map((s) => [s.subject_id, s]));
  const best = progress.strongest ? byId.get(progress.strongest) : undefined;
  const focus = progress.weakest ? byId.get(progress.weakest) : undefined;
  const fmt = (v: number) =>
    useGpa
      ? localizedDigits(formatGpa(v))
      : `${localizedDigits(v.toFixed(0))}%`;

  return (
    <Section id="ov-progress" icon={IconChartLine} title={title}>
      {latest !== null && (
        <p className="flex items-baseline gap-2">
          <span className="text-muted-foreground text-sm">
            {useGpa ? t("progress.gpa") : t("progress.percentage")}
          </span>
          <span className="text-2xl font-bold tabular-nums">{fmt(latest)}</span>
        </p>
      )}
      {points.length >= 2 ? (
        <figure aria-label={t("progress.chartLabel")}>
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-40 w-full"
          >
            <LineChart
              data={points}
              margin={{ top: 8, left: 0, right: 12, bottom: 0 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="i"
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => localizedDigits(String(v))}
              />
              <YAxis
                width={32}
                tickLine={false}
                axisLine={false}
                domain={useGpa ? [0, 5] : [0, 100]}
                tickCount={useGpa ? 6 : 5}
                tickFormatter={(v: number) => localizedDigits(String(v))}
              />
              <Line
                dataKey="score"
                type="monotone"
                stroke="var(--color-score)"
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartContainer>
          <figcaption className="text-muted-foreground mt-1 grid gap-0.5 text-xs">
            {points.map((p) => (
              <span key={p.i} className="truncate">
                {localizedDigits(String(p.i))}. {p.exam}
                {p.score !== null && ` · ${fmt(p.score)}`}
              </span>
            ))}
          </figcaption>
        </figure>
      ) : (
        <p className="text-muted-foreground text-sm">{t("progress.oneExam")}</p>
      )}
      {(best || focus) && (
        <dl className="grid grid-cols-2 gap-3">
          {best && best.vs_own_average !== null && (
            <div className="bg-muted/50 rounded-lg p-3">
              <dt className="text-muted-foreground text-xs">
                {t("progress.strongest")}
              </dt>
              <dd className="truncate font-semibold">
                {pick(best.name, best.name_bn)}
              </dd>
              <dd className={cn("text-xs", toneTextClass.success)}>
                {t("progress.vsAverage", {
                  value: signed(best.vs_own_average),
                })}
              </dd>
            </div>
          )}
          {focus && focus.vs_own_average !== null && (
            <div className="bg-muted/50 rounded-lg p-3">
              <dt className="text-muted-foreground text-xs">
                {t("progress.focus")}
              </dt>
              <dd className="truncate font-semibold">
                {pick(focus.name, focus.name_bn)}
              </dd>
              <dd className="text-muted-foreground text-xs">
                {t("progress.vsAverage", {
                  value: signed(focus.vs_own_average),
                })}
              </dd>
            </div>
          )}
        </dl>
      )}
      {progress.subjects.some((s) => s.series.length >= 2) && (
        <div className="grid gap-2">
          <h3 className="text-muted-foreground text-xs font-medium">
            {t("progress.subjects")}
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {progress.subjects
              .filter((s) => s.series.length >= 2)
              .map((s) => {
                const last = s.series.at(-1)!.percentage;
                const prev = s.series.at(-2)!.percentage;
                const up = last > prev;
                const Arrow = up ? IconArrowUpRight : IconArrowDownRight;
                return (
                  <li
                    key={s.subject_id}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {pick(s.name, s.name_bn)}
                    </span>
                    <ChartContainer
                      config={sparkConfig}
                      className="aspect-auto h-6 w-16 shrink-0"
                      aria-hidden
                    >
                      <LineChart
                        data={s.series}
                        margin={{ top: 2, bottom: 2, left: 2, right: 2 }}
                      >
                        <YAxis hide domain={[0, 100]} />
                        <Line
                          dataKey="percentage"
                          stroke="var(--color-percentage)"
                          strokeWidth={1.5}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ChartContainer>
                    <span className="w-10 text-right text-sm tabular-nums">
                      {localizedDigits(last.toFixed(0))}%
                    </span>
                    {last !== prev && (
                      <Arrow
                        className={cn(
                          "size-4 shrink-0",
                          up ? toneTextClass.success : "text-muted-foreground"
                        )}
                        aria-hidden
                      />
                    )}
                  </li>
                );
              })}
          </ul>
        </div>
      )}
      <p className="text-muted-foreground text-xs">{t("progress.ownOnly")}</p>
    </Section>
  );
}

function milestoneText(
  m: Milestone,
  t: ReturnType<typeof useTranslation<"family">>["t"],
  pick: ReturnType<typeof useContent>
) {
  switch (m.kind) {
    case "improved_subjects":
      return t("milestones.improved_subjects", { n: formatCount(m.n) });
    case "personal_best":
      return t("milestones.personal_best", {
        subject: pick(m.subject, m.subject_bn),
      });
    case "gpa_up":
      return t("milestones.gpa_up");
    case "all_passed":
      return t("milestones.all_passed");
  }
}

/**
 * Milestones (FD-S-09/10/16, FD-G-16): hidden when there are none. Pip
 * appears once, only with a milestone from the last 7 days, and only with
 * playful effects on; it pops in unless motion is off.
 */
export function MilestonesSection({ milestones }: { milestones: Milestone[] }) {
  const { t } = useTranslation("family");
  const pick = useContent();
  const delight = useDelight();
  if (!milestones.length) return null;
  const fresh = milestones.some((m) => m.today);
  return (
    <Section id="ov-milestones" icon={IconStar} title={t("milestones.title")}>
      <div className="flex items-start gap-3">
        {fresh && delight.playful && delight.level >= 2 && (
          <span
            data-slot="delight-motion"
            className="animate-in zoom-in-75 fade-in duration-500"
          >
            <Mascot pose="point" size="sm" />
          </span>
        )}
        <ul className="grid min-w-0 flex-1 gap-2">
          {milestones.map((m) => (
            <li
              key={`${m.kind}-${m.kind === "personal_best" ? m.subject_id : m.exam_id}`}
              className="flex items-start gap-2"
            >
              <IconStar
                className={cn("mt-0.5 size-4 shrink-0", toneTextClass.warning)}
                aria-hidden
              />
              <span className="min-w-0 text-sm">
                <span className="font-medium">{milestoneText(m, t, pick)}</span>
                {m.today && (
                  <span
                    className={cn(
                      "ml-2 text-xs font-semibold",
                      toneTextClass.brand
                    )}
                  >
                    {t("milestones.new")}
                  </span>
                )}
                <span className="text-muted-foreground block text-xs">
                  {m.exam_name}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
