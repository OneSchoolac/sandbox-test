import Button from "@/components/common/Button";
import Tabs from "@/components/common/Tabs";
import TabsContent from "@/components/common/Tabs/TabsContent";
import TabsList from "@/components/common/Tabs/TabsList";
import TabsTrigger from "@/components/common/Tabs/TabsTrigger";
import { DialogShell } from "@/components/DialogShell";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { IconAlertTriangle } from "@tabler/icons-react";
import { getRouteApi, useBlocker } from "@tanstack/react-router";
import { AuthContext } from "@/context/AuthProvider";
import { useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  RemovePhotoDialog,
  SignOutOthersDialog,
} from "./components/AccountDialogs";
import { ChangeEmailDialog } from "./components/ChangeEmailDialog";
import { ForgotCurrentPasswordDialog } from "./components/ForgotCurrentPasswordDialog";
import { NotificationsTab } from "./components/NotificationsTab";
import { PreferencesTab } from "./components/PreferencesTab";
import { ProfileCard } from "./components/ProfileCard";
import { SecurityTab } from "./components/SecurityTab";
import { confirmEmailChange } from "./store";
import { accountTabs, type AccountDialog, type AccountTab } from "./type";

const route = getRouteApi("/account/");

// Figma "05 · Account" (05.00 – 05.07), adapted by PRD identity/05. One page
// for every role; Notifications is Owner-only. The tab lives in the URL (?tab=…).
export default function AccountPage() {
  const { me } = useContext(AuthContext);
  const { t } = useTranslation("account");
  const isOwner = me?.role === "owner";
  const tabs = accountTabs.filter(
    (item) => item !== "notifications" || isOwner
  );
  const search = route.useSearch();
  const tab = tabs.find((item) => item === search.tab) ?? "profile";
  const { email_confirmed } = search;
  const navigate = route.useNavigate();

  // One overlay at a time; the last one stays mounted while it animates out.
  const [dialog, setDialog] = useState<AccountDialog | null>(null);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const openDialog = (next: AccountDialog) => {
    setDialog(next);
    setSession((count) => count + 1);
    setOpen(true);
  };
  const shared = { open, onOpenChange: setOpen };

  // Unsaved profile edits: confirm before switching tab or leaving the page.
  const [dirty, setDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<AccountTab>();
  const blocker = useBlocker({
    shouldBlockFn: ({ next }) => dirty && next.pathname !== "/account",
    enableBeforeUnload: () => dirty,
    withResolver: true,
  });

  const goToTab = (value: AccountTab) =>
    navigate({ search: value === "profile" ? {} : { tab: value } });

  // Landing from the email-change confirmation link.
  useEffect(() => {
    if (!email_confirmed) return;
    void confirmEmailChange().then(() =>
      toast.success(t("emailUpdated"))
    );
    navigate({ search: tab === "profile" ? {} : { tab }, replace: true });
  }, [email_confirmed, navigate, tab, t]);

  const discardOpen = blocker.status === "blocked" || !!pendingTab;
  const keepEditing = () => {
    if (blocker.status === "blocked") blocker.reset();
    setPendingTab(undefined);
  };
  const discard = () => {
    setDirty(false);
    if (blocker.status === "blocked") blocker.proceed();
    if (pendingTab) goToTab(pendingTab);
    setPendingTab(undefined);
  };

  return (
    <Page>
      <PageHeader
        title={t("title")}
        description={isOwner ? t("descriptionOwner") : t("description")}
      />

      <Tabs
        value={tab}
        onValueChange={(value) => {
          if (dirty && tab === "profile") setPendingTab(value as AccountTab);
          else goToTab(value as AccountTab);
        }}
        orientation="vertical"
        className="flex-col gap-6 lg:flex-row lg:items-start lg:gap-8"
      >
        <TabsList className="h-auto w-full flex-row items-stretch gap-1 overflow-x-auto bg-transparent p-0 lg:w-60 lg:flex-col">
          {tabs.map((item) => (
            <TabsTrigger
              key={item}
              value={item}
              className="text-muted-foreground data-[state=active]:text-foreground data-[state=active]:bg-card dark:data-[state=active]:bg-card data-[state=active]:border-border h-10 flex-none justify-start px-3 data-[state=active]:font-semibold data-[state=active]:shadow-xs"
            >
              {t(`tabs.${item}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="profile" className="min-w-0 flex-1">
          <ProfileCard
            onRemovePhoto={() => openDialog("removePhoto")}
            onChangeEmail={() => openDialog("changeEmail")}
            onDirtyChange={setDirty}
          />
        </TabsContent>
        <TabsContent value="preferences" className="min-w-0 flex-1">
          <PreferencesTab />
        </TabsContent>
        <TabsContent value="security" className="min-w-0 flex-1">
          <SecurityTab openDialog={openDialog} />
        </TabsContent>
        {isOwner && (
          <TabsContent value="notifications" className="min-w-0 flex-1">
            <NotificationsTab />
          </TabsContent>
        )}
      </Tabs>

      {dialog === "removePhoto" && (
        <RemovePhotoDialog key={session} {...shared} />
      )}
      {dialog === "signOutOthers" && (
        <SignOutOthersDialog key={session} {...shared} />
      )}
      {dialog === "changeEmail" && (
        <ChangeEmailDialog key={session} {...shared} />
      )}
      {dialog === "forgotPassword" && (
        <ForgotCurrentPasswordDialog key={session} {...shared} />
      )}

      <DialogShell
        open={discardOpen}
        onOpenChange={(next) => !next && keepEditing()}
        size="sm"
        icon={IconAlertTriangle}
        iconTone="warning"
        title={t("discardTitle")}
        description={t("discardHint")}
        footer={
          <>
            <Button variant="outline" size="lg" onClick={keepEditing}>
              {t("actions.keepEditing", { ns: "common" })}
            </Button>
            <Button variant="destructive" size="lg" onClick={discard}>
              {t("actions.discard", { ns: "common" })}
            </Button>
          </>
        }
      />
    </Page>
  );
}
