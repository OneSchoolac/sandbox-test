import {
  getInstituteRoutineSettings,
  putInstituteRoutineSettings,
} from "@/api/services/routineService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { QueryState } from "@/components/QueryState";
import { errorMessage } from "@/api/errors";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import type { Institute } from "../../InstitutesPage/type";

const key = (id: string) => ["platform", "institute", id, "routine-settings"] as const;

/** Owner: the school's class-routine rules. The school's Admin can change them too. */
export function RoutineRulesCard({ institute }: { institute: Institute }) {
  const queryClient = useQueryClient();
  const settings = useQuery({
    queryKey: key(institute.id),
    queryFn: () => getInstituteRoutineSettings(institute.id),
  });
  const [limit, setLimit] = useState<string | null>(null);
  const value = limit ?? String(settings.data?.teacher_daily_limit ?? "");
  const number = Number(value);
  const valid = Number.isInteger(number) && number >= 1 && number <= 15;

  const save = useMutation({
    mutationFn: () => putInstituteRoutineSettings(institute.id, { teacher_daily_limit: number }),
    onSuccess: (data) => {
      queryClient.setQueryData(key(institute.id), data);
      setLimit(null);
      toast.success(`${institute.name}: teachers' daily limit is now ${data.teacher_daily_limit}`);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Class routine rules</CardTitle>
        <CardDescription>
          A routine warns when a teacher gets more classes in one day than this. It never blocks saving.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState query={settings} label="routine rules" loadingClassName="h-16">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (valid) save.mutate();
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="owner-daily-limit">Classes per teacher per day</Label>
              <Input
                id="owner-daily-limit"
                type="number"
                min={1}
                max={15}
                className="w-28"
                aria-invalid={!valid}
                value={value}
                onChange={(e) => setLimit(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline" disabled={!valid || limit === null || save.isPending}>
              {save.isPending ? "Saving…" : "Save"}
            </Button>
            {!valid && <p className="text-destructive w-full text-xs">Use a number from 1 to 15.</p>}
          </form>
        </QueryState>
      </CardContent>
    </Card>
  );
}
