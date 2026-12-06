import { Label } from "@/components/common/Label";
import RadioGroupItem from "@/components/common/RadioGroup/RadioGroupItem";
import { cn } from "@/lib/utils";
import { useId } from "react";

type RadioFieldProps = {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
};

/** One labelled option inside a common <RadioGroup>. */
export function RadioField({
  value,
  label,
  description,
  disabled,
}: RadioFieldProps) {
  const id = useId();

  return (
    <div className={cn("flex items-start gap-3", disabled && "opacity-60")}>
      <RadioGroupItem
        id={id}
        value={value}
        disabled={disabled}
        className="dark:border-ring dark:text-ring mt-0.5 size-4.5 dark:[&_svg]:fill-ring"
      />
      <div className="grid gap-1">
        <Label htmlFor={id} className="leading-snug font-normal">
          {label}
        </Label>
        {description && (
          <p className="text-muted-foreground text-xs">{description}</p>
        )}
      </div>
    </div>
  );
}
