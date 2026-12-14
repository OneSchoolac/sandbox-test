import ReadmissionPage from "@/pages/Admission/ReadmissionPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/apply/$slug/readmission")({
  component: ReadmissionPage,
});
