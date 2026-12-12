import type { PublicInstitute } from "@/api/services/admissionPublicService";
import { IconSchool } from "@tabler/icons-react";

type InstituteHeaderProps = {
  institute: PublicInstitute;
  subtitle: string;
};

/** Institute name and logo at the top of the public admission pages. */
export function InstituteHeader({ institute, subtitle }: InstituteHeaderProps) {
  return (
    <div className="flex items-center gap-3">
      {institute.logo_url ? (
        <img
          src={institute.logo_url}
          alt=""
          className="size-12 shrink-0 rounded-lg border object-contain"
        />
      ) : (
        <span className="bg-muted text-muted-foreground flex size-12 shrink-0 items-center justify-center rounded-lg">
          <IconSchool className="size-6" />
        </span>
      )}
      <div className="grid min-w-0 gap-0.5">
        <h1 className="truncate text-lg font-bold sm:text-xl">
          {institute.name}
        </h1>
        <p className="text-muted-foreground text-sm">{subtitle}</p>
      </div>
    </div>
  );
}
