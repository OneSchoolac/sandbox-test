import type { InstituteFeature, InstituteType } from "../InstitutesPage/type";

// Labels for institute types and features.

export const instituteTypeLabels: Record<InstituteType, string> = {
  school: "School",
  college: "College",
  "school-college": "School & College",
  madrasah: "Madrasah (Aliya)",
  "english-medium": "English medium",
};

export const featureMeta: Record<
  InstituteFeature,
  { label: string; description: string }
> = {
  admission: {
    label: "Online admission",
    description: "Admission forms and applications",
  },
  results: {
    label: "Result management",
    description: "Exams, marks entry and result publishing",
  },
  users: {
    label: "User management",
    description: "Admins can create and manage users",
  },
  notices: {
    label: "Notice management",
    description: "Institute and class notices",
  },
  studentDashboard: {
    label: "Student dashboard",
    description: "Students sign in to see their results",
  },
  guardianDashboard: {
    label: "Guardian dashboard",
    description: "Guardians sign in to see results and notes",
  },
  attendance: {
    label: "Student attendance",
    description:
      "Roll calls, attendance rules and alerts. Rules can be prepared while it is off",
  },
  resultPolicy: {
    label: "Result policy",
    description:
      "Final results from several exams, class tests and school rules. The policy can be prepared while it is off",
  },
};

export const allFeaturesOn: Record<InstituteFeature, boolean> = {
  admission: true,
  results: true,
  users: true,
  notices: true,
  studentDashboard: true,
  guardianDashboard: true,
  // Off until the Owner switches it on (attendance #51).
  attendance: false,
  // Off until the Owner switches it on (result policy #69).
  resultPolicy: false,
};
