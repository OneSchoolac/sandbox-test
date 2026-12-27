import Tooltip from "@/components/common/Tooltip";
import TooltipContent from "@/components/common/Tooltip/TooltipContent";
import TooltipTrigger from "@/components/common/Tooltip/TooltipTrigger";
import { IconInfoCircle } from "@tabler/icons-react";
import { useState } from "react";

/** An info icon that explains a setting on hover, keyboard focus or tap. */
export function InfoTip({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex shrink-0 rounded-full outline-none focus-visible:ring-2"
        // Touch screens have no hover: a tap opens it instead of closing it.
        onPointerDown={(event) => event.preventDefault()}
        onClick={(event) => {
          event.preventDefault();
          setOpen(true);
        }}
      >
        <IconInfoCircle className="size-4" />
        <span className="sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-left leading-relaxed whitespace-pre-line">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}
