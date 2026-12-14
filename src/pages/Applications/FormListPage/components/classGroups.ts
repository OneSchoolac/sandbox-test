const ORDER = [
  "Pre-primary",
  "Primary",
  "Secondary",
  "Higher secondary",
  "Other",
] as const;

function groupOf(name: string): (typeof ORDER)[number] {
  if (/^(play|nursery|kg|shishu)/i.test(name)) return "Pre-primary";
  if (/^(hsc|alim|as level|a2 level)/i.test(name)) return "Higher secondary";
  if (/^o level/i.test(name)) return "Secondary";
  const grade = /^(?:class|grade|ebtedayi|dakhil) (\d+)/i.exec(name);
  if (!grade) return "Other";
  return Number(grade[1]) <= 5 ? "Primary" : "Secondary";
}

/** Class names by school level, keeping the given order inside each level. */
export function groupClasses(names: string[]) {
  return ORDER.map((label) => ({
    label,
    names: names.filter((name) => groupOf(name) === label),
  })).filter((group) => group.names.length);
}
