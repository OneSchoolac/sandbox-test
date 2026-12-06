import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuLabel from "@/components/common/DropdownMenu/DropdownMenuLabel";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import {
  IconDots,
  IconEye,
  IconKey,
  IconPencil,
  IconPower,
  IconSend,
  IconStack2,
} from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import type { Institute } from "../InstitutesPage/type";
import { useInstituteDialogs } from "./dialogs/context";

// Figma 01.07 · Row "⋯" → actions menu.
export function InstituteActionsMenu({ institute }: { institute: Institute }) {
  const navigate = useNavigate();
  const { openDialog, setSubscription } = useInstituteDialogs();
  const instituteId = institute.id;

  return (
    // Non-modal so the dialogs opened from it get focus cleanly.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <IconDots />
          <span className="sr-only">More actions for {institute.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-1.5">
        <DropdownMenuLabel className="text-muted-foreground truncate text-xs font-normal">
          {institute.name}
        </DropdownMenuLabel>
        <DropdownMenuItem
          className="py-2"
          onSelect={() =>
            navigate({
              to: "/institutes/$instituteId",
              params: { instituteId },
            })
          }
        >
          <IconEye />
          View details
        </DropdownMenuItem>
        <DropdownMenuItem
          className="py-2"
          onSelect={() => openDialog({ kind: "edit", instituteId })}
        >
          <IconPencil />
          Edit info
        </DropdownMenuItem>
        <DropdownMenuItem
          className="py-2"
          onSelect={() => openDialog({ kind: "notice", instituteId })}
        >
          <IconSend />
          Send notice
        </DropdownMenuItem>
        <DropdownMenuItem
          className="py-2"
          onSelect={() => openDialog({ kind: "reset", instituteId })}
        >
          <IconKey />
          Reset admin password
        </DropdownMenuItem>
        <DropdownMenuItem
          className="py-2"
          onSelect={() => openDialog({ kind: "plan", instituteId })}
        >
          <IconStack2 />
          Change plan
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {institute.subscriptionOn ? (
          <DropdownMenuItem
            variant="destructive"
            className="py-2"
            onSelect={() => setSubscription(instituteId, false)}
          >
            <IconPower />
            Turn off subscription
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            className="py-2"
            onSelect={() => setSubscription(instituteId, true)}
          >
            <IconPower />
            Turn on subscription
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
