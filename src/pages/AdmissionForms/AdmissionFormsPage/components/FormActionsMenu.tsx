import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import {
  IconArchive,
  IconBuildingCommunity,
  IconCopy,
  IconDots,
} from "@tabler/icons-react";

type FormActionsMenuProps = {
  onDuplicate: () => void;
  onAssign: () => void;
  onArchive: () => void;
};

// Figma 02.01 · "⋯" → form actions (Assign to institutes from the interaction map).
export function FormActionsMenu({
  onDuplicate,
  onAssign,
  onArchive,
}: FormActionsMenuProps) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="size-10">
          <IconDots />
          <span className="sr-only">More form actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 p-1.5">
        <DropdownMenuItem className="py-2" onSelect={onDuplicate}>
          <IconCopy />
          Duplicate form
        </DropdownMenuItem>
        <DropdownMenuItem className="py-2" onSelect={onAssign}>
          <IconBuildingCommunity />
          Assign to institutes
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="py-2"
          onSelect={onArchive}
        >
          <IconArchive />
          Archive form
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
