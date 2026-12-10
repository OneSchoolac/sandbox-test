import { useMe } from "@/api/hooks/useMe";
import { DEFAULT_DATE_SETTINGS, setCurrentDateSettings, type DateSettings } from "@/lib/dates";

/**
 * The school's date settings (D12). Call it in a page root that shows dates: it
 * keeps `lib/dates` formatting in step and re-renders the page when they change.
 */
export function useDateSettings(): DateSettings {
  const { data: me } = useMe();
  const settings = me?.date_settings ?? DEFAULT_DATE_SETTINGS;
  setCurrentDateSettings(settings);
  return settings;
}
