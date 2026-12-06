import Avatar from "@/components/common/Avatar";
import AvatarFallback from "@/components/common/Avatar/AvatarFallback";
import AvatarImage from "@/components/common/Avatar/AvatarImage";
import { cn } from "@/lib/utils";
import { toneSolidClass } from "@/lib/tones";
import type { MemberAccount, MembershipInstitute } from "./type";

type AccountAvatarProps = {
  account: Pick<MemberAccount, "name" | "initials" | "photoUrl">;
  /** The institute the account is acting in, shown as a crest on the photo. */
  institute?: Pick<MembershipInstitute, "initials" | "tone">;
  size?: "md" | "lg";
  className?: string;
};

const sizes = {
  md: { avatar: "size-9 text-xs", badge: "size-4.5 text-[0.5rem]" },
  lg: { avatar: "size-12 text-sm", badge: "size-5.5 text-[0.5625rem]" },
};

/**
 * Round profile photo (person) with a small square crest (institute) on the
 * bottom-right: the same face reads as "me, at this school".
 */
export function AccountAvatar({
  account,
  institute,
  size = "md",
  className,
}: AccountAvatarProps) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <Avatar className={sizes[size].avatar}>
        {account.photoUrl && (
          <AvatarImage src={account.photoUrl} alt="" className="object-cover" />
        )}
        <AvatarFallback className="bg-foreground text-background font-semibold">
          {account.initials}
        </AvatarFallback>
      </Avatar>
      {institute && (
        <span
          aria-hidden
          className={cn(
            "ring-background absolute -right-1 -bottom-1 flex items-center justify-center rounded-[0.3rem] leading-none font-bold ring-2",
            sizes[size].badge,
            toneSolidClass[institute.tone]
          )}
        >
          {institute.initials}
        </span>
      )}
    </span>
  );
}
