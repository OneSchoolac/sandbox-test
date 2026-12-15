import type { FamilyChildCard } from "@/api/services/familyService";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuRadioGroup from "@/components/common/DropdownMenu/DropdownMenuRadioGroup";
import DropdownMenuRadioItem from "@/components/common/DropdownMenu/DropdownMenuRadioItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import { useContent } from "@/i18n/content";
import { toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconChevronDown } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { childTone } from "../../FamilyHomePage/data";

const Dot = ({ index }: { index: number }) => (
  <span
    aria-hidden
    className={cn(
      "size-2 shrink-0 rounded-full",
      toneDotClass[childTone(index)]
    )}
  />
);

/** Colour-coded sibling switcher (FD-G-14); guardians with 2+ children. */
export function ChildSwitcher({
  current,
  siblings,
}: {
  current: string;
  siblings: FamilyChildCard[];
}) {
  const { t } = useTranslation("family");
  const pick = useContent();
  const navigate = useNavigate();
  const active = siblings.find((c) => c.id === current);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="min-h-11 max-w-56 min-w-0 shrink">
          {active && <Dot index={active.color_index} />}
          <span className="truncate">
            {active
              ? pick(active.name, active.name_bn)
              : t("overview.switchChild")}
          </span>
          <IconChevronDown />
          <span className="sr-only">{t("overview.switchChild")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuRadioGroup
          value={current}
          onValueChange={(id) =>
            void navigate({
              to: "/children/$studentId",
              params: { studentId: id },
            })
          }
        >
          {siblings.map((c) => (
            <DropdownMenuRadioItem key={c.id} value={c.id} className="min-h-11">
              <Dot index={c.color_index} />
              {pick(c.name, c.name_bn)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
