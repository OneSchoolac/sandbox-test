import logo from "@/assets/one-school-logo.svg";
import Button from "@/components/common/Button";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { ModeToggle } from "@/components/ToggleButton";
import { SUPPORT } from "@/utils/const";
import {
  IconCircleCheck,
  IconClipboardCheck,
  IconHelpCircle,
  IconLock,
  IconReportAnalytics,
  IconShieldCheck,
  IconWallet,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useState, type FC } from "react";
import { HelpDialog } from "./HelpDialog";

type PublicLayoutProps = {
  children: React.ReactNode;
};

const highlights = [
  {
    icon: IconClipboardCheck,
    title: "Online admission",
    text: "Forms you design, applications you can track.",
  },
  {
    icon: IconReportAnalytics,
    title: "Exams and results",
    text: "Marks entry, result sheets and publishing in one flow.",
  },
  {
    icon: IconWallet,
    title: "Fees and payments",
    text: "bKash, Nagad and bank payments with reminders.",
  },
];

const trust = [
  { icon: IconLock, label: "Encrypted data" },
  { icon: IconShieldCheck, label: "Role-based access" },
  { icon: IconCircleCheck, label: "Every login is logged" },
];

const year = new Date().getFullYear();

function Brand({ className }: { className?: string }) {
  return (
    <Link to="/login" className={className}>
      <span className="flex items-center gap-2.5">
        <img src={logo} alt="" className="size-9" />
        <span className="text-lg font-extrabold">OneSchool</span>
      </span>
    </Link>
  );
}

/**
 * Shell for sign-in and sign-up. Large screens: brand panel + form side by
 * side. Phones and tablets: just the form under a small logo.
 */
const PublicLayout: FC<PublicLayoutProps> = ({ children }) => {
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="bg-background grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="bg-primary text-primary-foreground dark:bg-card relative hidden flex-col justify-between overflow-hidden p-10 lg:flex xl:p-14">
        {/* Decorative rings */}
        <span
          aria-hidden
          className="border-primary-foreground/10 absolute -top-32 -right-32 size-96 rounded-full border-[3rem]"
        />
        <span
          aria-hidden
          className="border-primary-foreground/5 absolute -bottom-40 -left-24 size-[28rem] rounded-full border-[4rem]"
        />

        <Brand className="relative w-fit" />

        <div className="relative flex max-w-md flex-col gap-8">
          <div className="flex flex-col gap-3">
            <h2 className="text-4xl leading-tight font-extrabold tracking-tight">
              Every role in your school, one secure sign-in.
            </h2>
            <p className="text-primary-foreground/70 text-base">
              Owners, admins, teachers, students and guardians all sign in here.
              OneSchool reads your account and opens the dashboard that belongs
              to you, nothing more.
            </p>
          </div>
          <ul className="flex flex-col gap-5">
            {highlights.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="bg-primary-foreground/10 flex size-10 shrink-0 items-center justify-center rounded-lg">
                  <Icon className="size-5" />
                </span>
                <span className="grid gap-0.5">
                  <span className="font-semibold">{title}</span>
                  <span className="text-primary-foreground/70 text-sm">
                    {text}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex flex-col gap-4">
          <ul className="text-primary-foreground/80 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {trust.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-1.5">
                <Icon className="size-4" />
                {label}
              </li>
            ))}
          </ul>
          <p className="text-primary-foreground/60 text-sm">
            © {year} OneSchool
          </p>
        </div>
      </aside>

      <main className="flex min-h-svh flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center gap-2">
          <Brand className="mr-auto lg:invisible" />
          <LanguageSwitch />
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => setHelpOpen(true)}
          >
            <IconHelpCircle />
            <span className="hidden sm:inline">Need help?</span>
            <span className="sr-only sm:hidden">Need help?</span>
          </Button>
          <ModeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          {children}
        </div>
        <footer className="text-muted-foreground flex flex-col items-center gap-1 text-xs">
          <p className="flex gap-3">
            <a
              href={SUPPORT.privacyUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground hover:underline"
            >
              Privacy
            </a>
            <span aria-hidden>·</span>
            <a
              href={SUPPORT.termsUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground hover:underline"
            >
              Terms
            </a>
          </p>
          <p className="lg:hidden">© {year} OneSchool</p>
        </footer>
        <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
      </main>
    </div>
  );
};

export default PublicLayout;
