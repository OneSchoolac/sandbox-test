import type { Institute, InstituteFeature } from "../InstitutesPage/type";
import { featureMeta } from "../shared/profiles";
import { useSetFeature } from "../shared/store";

/** Feature switches save immediately and confirm with a toast (01.1 interaction map). */
export function useFeatureToggle(institute: Institute) {
  const mutation = useSetFeature(institute.id, institute.name);
  return {
    toggle: (feature: InstituteFeature, on: boolean) =>
      mutation.mutate({ feature, on, label: featureMeta[feature].label }),
    /** The switch that is saving right now, to show it as busy. */
    pending: mutation.isPending ? mutation.variables?.feature : undefined,
  };
}
