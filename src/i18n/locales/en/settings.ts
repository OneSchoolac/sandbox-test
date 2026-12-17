// Institute settings (namespace `settings`): Owner tab and the school's
// read-only view (spec institute-settings).
const settings = {
  tab: "Settings",
  title: "Settings",
  description: "How this school is set up. Each section saves on its own.",
  descriptionReadOnly: "How OneSchool has set up your school.",
  managed:
    "Managed by OneSchool. To change a setting, contact OneSchool support.",
  loadLabel: "settings",
  badge: { default: "Default", overridden: "Overridden" },
  defaultIs: "Default: {{value}}",
  reset: "Reset to default",
  resetDone: "{{field}} is back to the default",
  save: "Save",
  saving: "Saving…",
  saved: "{{section}} saved",
  unsaved: {
    title: "Leave without saving?",
    description: "Your changes in {{sections}} aren't saved yet.",
    stay: "Stay",
    leave: "Leave without saving",
  },
  none: "None",
  seconds: "{{count}} seconds",
  sections: {
    language: {
      title: "Language and region",
      description:
        "The language people start in, and the language of printed documents.",
    },
    family: {
      title: "Family experience",
      description:
        "How the student and guardian dashboards behave at this school.",
    },
    dashboard: {
      title: "Dashboard",
      description:
        "How often a teacher's live “Today” panel checks for changes while it is open. Longer saves mobile data.",
    },
    routine: {
      title: "Routine rules",
      description:
        "Warnings while building the class routine. They never block saving.",
    },
  },
  fields: {
    default_locale: {
      label: "Default language",
      hint: "For people who haven't chosen a language. Their own choice always wins.",
    },
    document_locale: {
      label: "Document language",
      hint: "Marksheets, admit cards and receipts.",
    },
    student_login_min_class: {
      label: "Student logins from",
      hint: "Younger students use their guardian's account.",
    },
    playful_effects: {
      label: "Playful effects",
      hint: "Animations and celebrations on family screens. Reduced-motion devices never animate.",
    },
    guardian_milestones: {
      label: "Milestones for guardians",
      hint: "Guardians see their child's milestones on the home screen.",
    },
    refresh_seconds: {
      label: "Refresh every (seconds)",
      hint: "From {{min}} to {{max}} seconds.",
    },
    attendance_live_seconds: {
      label: "Live attendance refresh (seconds)",
      hint: "How often the live attendance panels on the admin and teacher home update. From {{min}} to {{max}} seconds.",
    },
    teacher_daily_limit: {
      label: "Classes per teacher per day",
      hint: "More than this in a day shows a warning.",
    },
  },
  options: {
    locale: {
      none: "By role (Bangla for families, English for staff)",
      en: "English",
      bn: "Bangla",
    },
    document: { en: "English", bn: "Bangla", both: "Both languages" },
    playful: {
      user_opt_out: "On (people can turn them off)",
      user_opt_in: "Off (people can turn them on)",
      locked_off: "Off for everyone",
    },
    onOff: { true: "Shown", false: "Hidden" },
    noLimit: "Every class",
  },
  errors: {
    range: "Use a whole number from {{min}} to {{max}}.",
  },
};

export default settings;
