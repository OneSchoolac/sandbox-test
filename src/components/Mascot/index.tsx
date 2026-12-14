import { cn } from "@/lib/utils";

export type MascotPose = "wave" | "point";

const SIZE = { sm: "size-[52px]", md: "size-24", lg: "size-[136px]" } as const;

/**
 * Pip, OneSchool's mascot: a friendly ink drop in a graduation cap
 * (docs/design-themes/06-mascot.md). Placeholder art until the designer's pose
 * set lands. Decorative: what Pip "says" goes in text next to it. Static: the
 * idle animation is for delight level 2+, and admin screens are level 1.
 * At most one Pip per screen.
 */
export function Mascot({
  pose = "wave",
  size = "md",
  className,
}: {
  pose?: MascotPose;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  return (
    <svg
      data-slot="mascot"
      viewBox="0 0 120 120"
      aria-hidden
      className={cn("shrink-0", SIZE[size], className)}
    >
      <ellipse
        cx="60"
        cy="112"
        rx="30"
        ry="5"
        className="fill-foreground"
        opacity=".08"
      />
      {/* body: an ink drop, with a shade and a shine */}
      <path
        d="M60 18c18 22 36 38 36 58a36 36 0 0 1-72 0c0-20 18-36 36-58Z"
        className="fill-quest"
      />
      <path
        d="M60 18c18 22 36 38 36 58a36 36 0 0 1-12 27C92 70 70 46 60 18Z"
        className="fill-quest-deep"
        opacity=".35"
      />
      <ellipse
        cx="44"
        cy="58"
        rx="7"
        ry="11"
        className="fill-mascot-eye"
        opacity=".35"
        transform="rotate(-20 44 58)"
      />
      <ellipse cx="60" cy="88" rx="20" ry="14" className="fill-quest-soft" />
      {/* eyes look up when pointing */}
      {[48, 72].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="70" rx="8" ry="9" className="fill-mascot-eye" />
          <circle
            cx={x + 2}
            cy={pose === "point" ? 67 : 71}
            r="4.5"
            className="fill-mascot-ink"
          />
          <circle
            cx={x + 3.5}
            cy={pose === "point" ? 65 : 69}
            r="1.5"
            className="fill-mascot-eye"
          />
        </g>
      ))}
      <ellipse
        cx="40"
        cy="82"
        rx="5"
        ry="3"
        className="fill-life"
        opacity=".45"
      />
      <ellipse
        cx="80"
        cy="82"
        rx="5"
        ry="3"
        className="fill-life"
        opacity=".45"
      />
      <path
        d="M53 82q7 7 14 0"
        className="stroke-mascot-ink"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      {/* arms: `point` reaches up and to the right (toward the top bar) */}
      {pose === "point" ? (
        <>
          <path
            d="M92 72q10-12 12-30"
            className="stroke-quest"
            strokeWidth="9"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="104.5" cy="38" r="5.5" className="fill-quest" />
        </>
      ) : (
        <path
          d="M92 74q12-6 14-18"
          className="stroke-quest"
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
        />
      )}
      <path
        d="M28 80q-8 6-8 14"
        className="stroke-quest"
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
      />
      {/* graduation cap: navy with a gold tassel */}
      <path d="M38 30l22-10 22 10-22 10Z" className="fill-primary" />
      <path
        d="M48 34v8q12 6 24 0v-8l-12 6Z"
        className="fill-primary"
        opacity=".8"
      />
      <path d="M82 30v12" className="stroke-reward" strokeWidth="2.5" />
      <circle cx="82" cy="44" r="3" className="fill-reward" />
    </svg>
  );
}
