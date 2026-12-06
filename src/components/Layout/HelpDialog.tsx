import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { SUPPORT } from "@/utils/const";
import { IconBook, IconMail, IconPhone } from "@tabler/icons-react";

type HelpDialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

// Figma 00.03 · "Need help signing in?" (PRD identity/01 §Help dialog).
export function HelpDialog({ open, onOpenChange }: HelpDialogProps) {
  const rows = [
    {
      icon: IconPhone,
      label: `Call ${SUPPORT.phone}`,
      href: SUPPORT.phoneHref,
      hint: SUPPORT.hours,
    },
    {
      icon: IconMail,
      label: SUPPORT.email,
      href: `mailto:${SUPPORT.email}`,
      hint: "We usually reply within 4 hours",
    },
    {
      icon: IconBook,
      label: "Help centre",
      href: SUPPORT.helpCentreUrl,
      hint: "Sign-in, password and result questions",
      external: true,
    },
  ];

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Need help signing in?"
      description="OneSchool support is open Saturday to Thursday, 9 am – 6 pm."
      footer={
        <Button size="lg" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      }
    >
      <ul className="flex flex-col gap-1">
        {rows.map(({ icon: Icon, label, href, hint, external }) => (
          <li key={label}>
            <a
              href={href}
              {...(external && { target: "_blank", rel: "noreferrer" })}
              className="hover:bg-accent focus-visible:ring-ring/50 flex items-center gap-3 rounded-lg p-2.5 outline-none focus-visible:ring-[3px]"
            >
              <span className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-lg">
                <Icon className="size-5" />
              </span>
              <span className="grid gap-0.5">
                <span className="text-sm font-semibold">{label}</span>
                <span className="text-muted-foreground text-xs">{hint}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="bg-muted text-muted-foreground mt-4 rounded-lg p-3 text-sm">
        Students, guardians and teachers: your school office can reset your
        password fastest.
      </p>
    </DialogShell>
  );
}
