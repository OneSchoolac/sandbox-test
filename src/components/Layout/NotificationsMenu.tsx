import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import { cn } from "@/lib/utils";
import { toneDotClass } from "@/lib/tones";
import { IconBell } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ConsoleNotification } from "./consoles/type";

export function NotificationsMenu({ items, unreadCount, onMarkRead, busy, error, loading }: { items: ConsoleNotification[]; unreadCount?: number; onMarkRead?: () => void; busy?: boolean; error?: boolean; loading?: boolean }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [localUnread, setUnread] = useState(items.length > 0);
  useEffect(() => setUnread(items.length > 0), [items.length]);

  const unread = unreadCount === undefined ? localUnread : unreadCount > 0;
  return <DropdownMenu>
    <DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="relative size-10">
      <IconBell />{unread && <span className="bg-destructive absolute top-2 right-2.5 size-1.5 rounded-full" />}
      <span className="sr-only">{unread ? t("notifications.unread") : t("notifications.title")}</span>
    </Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-100 max-w-[calc(100vw-2rem)] p-0">
      <div className="flex items-center justify-between border-b px-4 py-3"><p className="font-semibold">{t("notifications.title")}</p>
        <Button variant="link" className="text-ring h-auto p-0 text-sm font-semibold" disabled={!unread || busy} onClick={() => onMarkRead ? onMarkRead() : setUnread(false)}>{t("notifications.markAllRead")}</Button>
      </div>
      {loading ? <p className="p-4">{t("notifications.loading")}</p> : error ? <p role="alert" className="p-4 text-destructive">{t("notifications.failed")}</p> : items.length ? <div className="divide-y">{items.map((item) => <DropdownMenuItem key={item.id} onSelect={() => item.href && navigate({ href: item.href })} className="items-start gap-3 rounded-none px-4 py-3">
        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", unread ? toneDotClass[item.tone] : "bg-muted-foreground/30")} />
        <span className="grid gap-1"><span className="text-sm leading-snug">{item.text}</span><span className="text-muted-foreground text-xs">{item.time}</span></span>
      </DropdownMenuItem>)}</div> : <p className="text-muted-foreground px-4 py-8 text-center text-sm">{t("notifications.empty")}</p>}
    </DropdownMenuContent>
  </DropdownMenu>;
}
