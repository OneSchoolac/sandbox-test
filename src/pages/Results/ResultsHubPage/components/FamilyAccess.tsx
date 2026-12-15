import { errorMessage } from "@/api/errors";
import {
  getResultSettings,
  putResultSettings,
} from "@/api/services/resultsService";
import Button from "@/components/common/Button";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { Switch } from "@/components/common/Switch";
import { CopyButton } from "@/components/CopyButton";
import { useAuth } from "@/hooks/useAuth";
import { IconExternalLink, IconUsers } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

const KEY = ["results", "settings"] as const;

/**
 * How families reach results (PRD 08 R-S1, P5): the public check link to
 * share, and whether family marksheets show merit positions. Set once a year
 * at most, so it lives behind a header button instead of above the work.
 */
export function FamilyAccess() {
  const { me, can } = useAuth();
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const settings = useQuery({ queryKey: KEY, queryFn: getResultSettings });
  const save = useMutation({
    mutationFn: putResultSettings,
    onSuccess: (data) => {
      client.setQueryData(KEY, data);
      toast.success(
        data.show_positions
          ? "Families now see positions."
          : "Positions are hidden from families."
      );
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const link = me?.institute
    ? `${window.location.origin}/check-result/${me.institute.slug}`
    : null;
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <IconUsers />
        Family access
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b px-6 py-5 pr-12">
            <SheetTitle className="text-lg">Family access</SheetTitle>
            <SheetDescription>
              How students and guardians see published results.
            </SheetDescription>
          </SheetHeader>
          <div className="grid grid-cols-1 gap-6 p-6 text-sm">
            {link && (
              <section className="grid min-w-0 grid-cols-1 gap-2">
                <h3 className="font-semibold">Public result page</h3>
                <p className="text-muted-foreground">
                  Anyone with a student&apos;s ID or roll and the phone or email
                  on record can check a published result here, without signing
                  in. Share it on your website, Facebook page or in an SMS.
                </p>
                <div className="bg-muted/40 flex items-center gap-2 rounded-lg border p-2 pl-3">
                  <span className="min-w-0 flex-1 truncate" title={link}>
                    {link}
                  </span>
                  <CopyButton value={link} label="Copy result link" />
                  <Button variant="ghost" size="icon" asChild>
                    <a href={link} target="_blank" rel="noreferrer">
                      <IconExternalLink />
                      <span className="sr-only">Open the public page</span>
                    </a>
                  </Button>
                </div>
              </section>
            )}
            <label className="flex items-start gap-4 rounded-lg border p-4">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  Show positions to families
                </span>
                <span className="text-muted-foreground block">
                  Section and class positions on guardian and student
                  marksheets. Staff always see them.
                </span>
              </span>
              <Switch
                checked={settings.data?.show_positions ?? true}
                disabled={
                  !settings.data || save.isPending || !can("results:publish")
                }
                onCheckedChange={(checked: boolean) =>
                  save.mutate({ show_positions: checked })
                }
              />
            </label>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
