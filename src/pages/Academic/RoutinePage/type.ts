export const routineViews = ["class", "teacher", "room", "mine", "cover"] as const;

export type RoutineView = (typeof routineViews)[number];

/**
 * `/routines?view=class&id=<section id>` (or a teacher / room id);
 * `view=cover&date=YYYY-MM-DD` for one day's cover sheet.
 */
export type RoutineSearch = { view?: RoutineView; id?: string; date?: string };
