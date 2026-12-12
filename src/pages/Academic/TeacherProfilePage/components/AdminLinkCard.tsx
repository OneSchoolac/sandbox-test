import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import { linkTeacherAdmin, type ApiTeacher } from "@/api/services/schoolService";
import { listUsers } from "@/api/services/usersService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

/** A principal or admin who also teaches (owner decision 2026-12-12): link
 * their admin login to this profile so they enter marks for its papers from
 * the Admin console. Teacher logins are managed separately (Create login). */
export function AdminLinkCard({ teacher }: { teacher: ApiTeacher }) {
  const linked = teacher.account?.role === "admin";
  const admins = useQuery({
    queryKey: ["users", "admins"],
    queryFn: () => listUsers("/users"),
    enabled: !teacher.account,
    select: (page) => page.items.filter((user) => user.role === "admin" && user.status !== "disabled"),
  });
  const [choice, setChoice] = useState("");
  const link = useSchoolMutation<string | null>({
    mutationFn: (membershipId) => linkTeacherAdmin(teacher.id, membershipId),
    invalidate: [schoolKeys.teachers],
    success: (_, membershipId) => membershipId ? "Admin login linked. They see My teaching after signing in again." : "Admin login unlinked",
  });
  if (teacher.account && !linked) return null;
  return (
    <Card className="gap-3 py-5 shadow-xs">
      <CardHeader className="gap-1 px-6">
        <CardTitle className="text-base">Admin who also teaches</CardTitle>
        <CardDescription>
          {linked
            ? `Linked to the admin login ${teacher.account?.email ?? ""}. They enter marks for this teacher's papers from the Admin console (My teaching).`
            : "If this teacher is also an admin or the principal, link their admin login. They keep one console and get My teaching for their own classes and papers."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2 px-6">
        {linked ? (
          <Button variant="outline" disabled={link.isPending} onClick={() => link.mutate(null)}>Unlink admin login</Button>
        ) : (
          <>
            <select aria-label="Admin login" className="bg-background h-10 min-w-64 rounded-md border px-3 text-sm" value={choice} onChange={(event) => setChoice(event.target.value)}>
              <option value="">{admins.isPending ? "Loading admins…" : "Choose an admin"}</option>
              {(admins.data ?? []).map((user) => <option key={user.id} value={user.id}>{user.name} · {user.email}</option>)}
            </select>
            <Button disabled={!choice || link.isPending} onClick={() => link.mutate(choice)}>Link admin login</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
