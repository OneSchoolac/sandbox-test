import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DialogShell } from "@/components/DialogShell";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import * as api from "@/api/services/classTestService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { QueryState } from "@/components/QueryState";

export function ClassTests() {
  const { t } = useTranslation("resultPolicy");
  const qc = useQueryClient();
  const [deleteId, setDeleteId] = useState("");
  const assignments = useQuery({
    queryKey: ["class-test-assignments"],
    queryFn: api.assignments,
  });
  const [scope, setScope] = useState("");
  const options = assignments.data ?? [];
  const selected =
    options.find((a) => `${a.class_section_id}:${a.subject_id}` === scope) ??
    options[0];
  const tests = useQuery({
    queryKey: ["class-tests", selected?.class_section_id, selected?.subject_id],
    queryFn: () => api.list(selected.class_section_id, selected.subject_id),
    enabled: !!selected,
  });
  const [testId, setTestId] = useState("");
  const active = tests.data?.find((t) => t.id === testId);
  const sheet = useQuery({
    queryKey: ["class-test-sheet", testId],
    queryFn: () => api.sheet(testId),
    enabled: !!active,
  });
  const [drafts, setDrafts] = useState<Record<string, api.Mark>>({});
  const [form, setForm] = useState({
    title: "",
    test_date: new Date().toISOString().slice(0, 10),
    full_marks: "20",
  });
  const [editing, setEditing] = useState("");
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["class-tests"] });
    void qc.invalidateQueries({ queryKey: ["class-test-sheet"] });
  };
  const create = useMutation({
    mutationFn: () =>
      api.create({
        class_section_id: selected.class_section_id,
        subject_id: selected.subject_id,
        ...form,
        title: form.title || null,
      }),
    onSuccess: (created) => {
      refresh();
      setTestId(created.id);
      toast.success(t("classTests.saved"));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const update = useMutation({
    mutationFn: () =>
      api.update(editing, { ...form, title: form.title || null }),
    onSuccess: () => {
      refresh();
      setEditing("");
      toast.success(t("classTests.updated"));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.remove(id),
    onSuccess: () => {
      refresh();
      setTestId("");
      toast.success(t("classTests.deleted"));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const save = useMutation({
    mutationFn: () =>
      api.save(
        testId,
        (sheet.data?.items ?? [])
          .filter((r) => drafts[r.student_id] || r.entry_status !== "pending")
          .map(
            (r) =>
              drafts[r.student_id] ?? {
                student_id: r.student_id,
                entry_status: r.entry_status as "entered" | "absent",
                marks_obtained: r.marks_obtained,
              }
          )
      ),
    onSuccess: () => {
      refresh();
      setDrafts({});
      toast.success(t("classTests.marksSaved"));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <section
      className="rounded-xl border border-border bg-card p-4 sm:p-6"
      id="class-tests"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold"> {t("classTests.title")}</h2>
          <p className="text-sm text-muted-foreground">
            {" "}
            {t("classTests.description")}
          </p>
        </div>
      </div>
      <QueryState query={assignments} label={t("classTests.assignments")}>
        {selected ? (
          <>
            <select
              className="mt-4 rounded-md border bg-background p-2"
              value={`${selected.class_section_id}:${selected.subject_id}`}
              onChange={(e) => {
                setScope(e.target.value);
                setTestId("");
              }}
              aria-label={t("classTests.sectionSubject")}
            >
              {options.map((a) => (
                <option
                  key={`${a.class_section_id}:${a.subject_id}`}
                  value={`${a.class_section_id}:${a.subject_id}`}
                >
                  {a.class_section_name} · {a.subject_name}
                </option>
              ))}
            </select>
            {!selected.locked && (
              <div className="mt-4 flex flex-wrap items-end gap-2">
                <label className="text-sm">
                  {" "}
                  {t("classTests.date")}
                  <Input
                    type="date"
                    value={form.test_date}
                    onChange={(e) =>
                      setForm({ ...form, test_date: e.target.value })
                    }
                  />
                </label>
                <label className="text-sm">
                  {" "}
                  {t("classTests.fullMarks")}
                  <Input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.full_marks}
                    onChange={(e) =>
                      setForm({ ...form, full_marks: e.target.value })
                    }
                    className="w-28"
                  />
                </label>
                <label className="text-sm">
                  {" "}
                  {t("classTests.optionalTitle")}
                  <Input
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                  />
                </label>
                <Button
                  disabled={
                    !form.test_date ||
                    Number(form.full_marks) <= 0 ||
                    create.isPending ||
                    update.isPending
                  }
                  onClick={() => (editing ? update.mutate() : create.mutate())}
                >
                  {editing
                    ? t("classTests.saveChanges")
                    : t("classTests.newTest")}
                </Button>
                {editing && (
                  <Button variant="outline" onClick={() => setEditing("")}>
                    {" "}
                    {t("classTests.cancel")}
                  </Button>
                )}
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {tests.data?.map((test) => (
                <div key={test.id} className="rounded-md border p-3 text-sm">
                  <button
                    className="font-semibold text-ring"
                    onClick={() => {
                      setTestId(test.id);
                      setDrafts({});
                    }}
                  >
                    {test.title || test.test_date}
                  </button>
                  <p>
                    {test.test_date} ·{" "}
                    {t("classTests.average", {
                      percent:
                        test.average_percent == null
                          ? "—"
                          : `${test.average_percent}%`,
                    })}
                  </p>
                  <p>
                    {t("classTests.entered", { count: test.entered })} ·{" "}
                    {t("classTests.absentCount", { count: test.absent })}
                  </p>
                  {!selected.locked && (
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(test.id);
                          setForm({
                            title: test.title || "",
                            test_date: test.test_date,
                            full_marks: String(test.full_marks),
                          });
                        }}
                      >
                        {" "}
                        {t("classTests.edit")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteId(test.id)}
                      >
                        {" "}
                        {t("classTests.delete")}
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {active && (
              <div className="mt-6">
                <h3 className="font-semibold">
                  {active.title || active.test_date} ·{" "}
                  {t("classTests.marksOutOf", { marks: active.full_marks })}
                </h3>
                <QueryState query={sheet} label={t("classTests.marksLabel")}>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-sm">
                      <thead>
                        <tr className="border-b text-left">
                          <th className="p-2"> {t("classTests.roll")}</th>
                          <th className="p-2"> {t("classTests.student")}</th>
                          <th className="p-2"> {t("classTests.marks")}</th>
                          <th className="p-2"> {t("classTests.absent")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sheet.data?.items.map((r) => {
                          const d = drafts[r.student_id] ?? r;
                          return (
                            <tr key={r.student_id} className="border-b">
                              <td className="p-2">{r.roll_number ?? "—"}</td>
                              <td className="p-2">{r.name}</td>
                              <td className="p-2">
                                <Input
                                  type="number"
                                  min="0"
                                  max={active.full_marks}
                                  step="0.01"
                                  className="w-24"
                                  disabled={
                                    sheet.data?.locked ||
                                    d.entry_status === "absent"
                                  }
                                  value={d.marks_obtained ?? ""}
                                  onChange={(e) =>
                                    setDrafts({
                                      ...drafts,
                                      [r.student_id]: {
                                        student_id: r.student_id,
                                        entry_status: "entered",
                                        marks_obtained: e.target.value,
                                      },
                                    })
                                  }
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="checkbox"
                                  checked={d.entry_status === "absent"}
                                  disabled={sheet.data?.locked}
                                  onChange={(e) =>
                                    setDrafts({
                                      ...drafts,
                                      [r.student_id]: {
                                        student_id: r.student_id,
                                        entry_status: e.target.checked
                                          ? "absent"
                                          : "entered",
                                        marks_obtained: e.target.checked
                                          ? null
                                          : "",
                                      },
                                    })
                                  }
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {!sheet.data?.locked && (
                    <Button
                      className="mt-3"
                      disabled={save.isPending || !Object.keys(drafts).length}
                      onClick={() => save.mutate()}
                    >
                      {" "}
                      {t("classTests.saveMarks")}
                    </Button>
                  )}
                  {sheet.data?.locked && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {" "}
                      {t("classTests.readOnly")}
                    </p>
                  )}
                </QueryState>
              </div>
            )}
          </>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {" "}
            {t("classTests.noAssignments")}
          </p>
        )}
      </QueryState>
      <DialogShell
        open={!!deleteId}
        onOpenChange={(open) => {
          if (!open) setDeleteId("");
        }}
        title={t("classTests.confirmTitle")}
        description={t("classTests.confirmDescription")}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteId("")}>
              {t("classTests.cancel")}
            </Button>
            <Button
              disabled={remove.isPending}
              onClick={() => {
                remove.mutate(deleteId);
                setDeleteId("");
              }}
            >
              {t("classTests.delete")}
            </Button>
          </>
        }
      />
    </section>
  );
}
