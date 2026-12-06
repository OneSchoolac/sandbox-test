/** Keep identifiers and explicit add/remove operations for the nested update API. */
export function mapModifiedFields<T extends object>(oldObj: T | undefined, newObj: T): T {
  const map = (before: unknown, after: unknown): unknown => {
    if (Array.isArray(after)) {
      const previous = Array.isArray(before) ? before : [];
      return after.map((item, index) => {
        const id = item && typeof item === "object" ? item.id : undefined;
        return map(id ? previous.find(x => x?.id === id) : previous[index], item);
      });
    }
    if (!after || typeof after !== "object") return after;
    const row = after as Record<string, unknown>;
    if (row.operation === "remove" || row.operation === "add") return row;
    const prior = before && typeof before === "object" ? before as Record<string, unknown> : {};
    const mapped = Object.fromEntries(Object.entries(row).map(([key, value]) => [key, map(prior[key], value)]));
    if (Object.keys(row).some(key => !Array.isArray(row[key]) && row[key] !== prior[key])) mapped.operation = "update";
    return mapped;
  };
  return map(oldObj, newObj) as T;
}
