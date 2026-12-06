import Checkbox from "@/components/common/Checkbox";
import { Label } from "@/components/common/Label";
import { cn } from "@/lib/utils";
import { useId } from "react";

type CheckboxFieldProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  className?: string;
};

/** Checkbox with a clickable label and optional helper line. */
export function CheckboxField({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  className,
}: CheckboxFieldProps) {
  const id = useId();

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        aria-describedby={description ? `${id}-description` : undefined}
        className="dark:data-[state=checked]:border-ring dark:data-[state=checked]:bg-ring mt-0.5 size-4.5"
      />
      <div className="grid gap-1">
        <Label htmlFor={id} className="leading-snug font-normal">
          {label}
        </Label>
        {description && (
          <p id={`${id}-description`} className="text-muted-foreground text-xs">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
