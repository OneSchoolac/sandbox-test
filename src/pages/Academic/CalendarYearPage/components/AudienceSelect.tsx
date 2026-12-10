import { useClassLevels } from "@/api/hooks/useSchool";
import { useBellSchedules } from "@/api/hooks/useRoutine";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectGroup } from "@/components/common/Select/SelectGroup";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectLabel } from "@/components/common/Select/SelectLabel";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";

/** Whose calendar the grid shows: everyone, staff, one class, or one shift. */
export function AudienceSelect({
  value,
  onValueChange,
}: {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const levels = useClassLevels();
  const bells = useBellSchedules();
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-full sm:w-60" aria-label="Show the calendar for">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All students</SelectItem>
        <SelectItem value="staff">Staff</SelectItem>
        {!!levels.data?.items.length && (
          <SelectGroup>
            <SelectLabel>Class</SelectLabel>
            {levels.data.items.map((level) => (
              <SelectItem key={level.id} value={`level:${level.id}`}>
                {level.name}
              </SelectItem>
            ))}
          </SelectGroup>
        )}
        {!!bells.data?.items.length && (
          <SelectGroup>
            <SelectLabel>Shift</SelectLabel>
            {bells.data.items.map((bell) => (
              <SelectItem key={bell.id} value={`bell:${bell.id}`}>
                {bell.name}
              </SelectItem>
            ))}
          </SelectGroup>
        )}
      </SelectContent>
    </Select>
  );
}
