import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import type { UserAccount } from "./type";
type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: UserAccount;
  instituteName: string;
  returnTo: string;
};
export function ViewAsUserDialog({ open, onOpenChange }: Props) {
  return <DialogShell open={open} onOpenChange={onOpenChange} title="Support access unavailable" description="Viewing another account requires server-managed support sessions. This service is not enabled yet." footer={<Button onClick={() => onOpenChange(false)}>Close</Button>} />;
}
