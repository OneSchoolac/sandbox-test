import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export type Assignment = {
  class_section_id: string;
  class_section_name: string;
  subject_id: string;
  subject_name: string;
  locked: boolean;
};
export type ClassTest = {
  id: string;
  class_section_id: string;
  subject_id: string;
  test_date: string;
  title: string | null;
  full_marks: string;
  average_percent: number | null;
  entered: number;
  absent: number;
};
export type TestRow = {
  student_id: string;
  name: string;
  roll_number: number | null;
  entry_status: "pending" | "entered" | "absent";
  marks_obtained: string | null;
};
export type TestSheet = { test: ClassTest; locked: boolean; items: TestRow[] };
export type Mark = {
  student_id: string;
  entry_status: "entered" | "absent";
  marks_obtained: string | null;
};

export const assignments = () =>
  call<Assignment[]>(apiClient.get("/class-tests/assignments"));
export const list = (sectionId: string, subjectId: string) =>
  call<ClassTest[]>(
    apiClient.get("/class-tests", {
      params: { class_section_id: sectionId, subject_id: subjectId },
    })
  );
export const create = (body: {
  class_section_id: string;
  subject_id: string;
  test_date: string;
  title: string | null;
  full_marks: string;
}) => call<ClassTest>(apiClient.post("/class-tests", body));
export const update = (
  id: string,
  body: { test_date: string; title: string | null; full_marks: string }
) => call<ClassTest>(apiClient.patch(`/class-tests/${id}`, body));
export const remove = (id: string) =>
  call<void>(apiClient.delete(`/class-tests/${id}`));
export const sheet = (id: string) =>
  call<TestSheet>(apiClient.get(`/class-tests/${id}/marks`));
export const save = (id: string, marks: Mark[]) =>
  call<TestSheet>(apiClient.put(`/class-tests/${id}/marks`, { marks }));
