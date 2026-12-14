import logo from "@/assets/one-school-logo.svg";
import { ApplicationStatusButton } from "@/components/Layout/ApplicationStatusButton";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { ModeToggle } from "@/components/ToggleButton";
import { SUPPORT } from "@/utils/const";
import type { FC } from "react";

type ApplicantLayoutProps = {
  children: React.ReactNode;
};

const year = new Date().getFullYear();

/**
 * Shell for the public admission pages (`/apply/…`, pilot D2/D9): a parent on
 * a phone sees the institute's form, not OneSchool's sign-in panel.
 */
const ApplicantLayout: FC<ApplicantLayoutProps> = ({ children }) => (
  <div className="bg-background flex min-h-svh flex-col">
    <header className="flex items-center gap-2 border-b px-4 py-3 print:hidden sm:px-6">
      <span className="mr-auto flex items-center gap-2">
        <img src={logo} alt="" className="size-7" />
        {/* The name makes way for the status button on phones. */}
        <span className="text-sm font-extrabold max-sm:sr-only">OneSchool</span>
      </span>
      <ApplicationStatusButton />
      <LanguageSwitch />
      <ModeToggle />
    </header>
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
      {children}
    </main>
    <footer className="text-muted-foreground flex flex-col items-center gap-1 px-4 pb-6 text-xs print:hidden">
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
      <p>© {year} OneSchool</p>
    </footer>
  </div>
);

export default ApplicantLayout;
