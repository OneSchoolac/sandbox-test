export const teacherTabs = ["overview", "service", "logins"] as const;

export type TeacherTab = (typeof teacherTabs)[number];

export type TeacherProfileSearch = { tab?: TeacherTab };
