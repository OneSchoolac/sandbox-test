import { cn } from "@/lib/utils";
import { useRef } from "react";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Accessible name for the group, e.g. "Verification code". */
  label?: string;
};

/**
 * One box per digit. Typing advances, Backspace goes back, arrows move, and
 * pasting a whole code fills every box. Works with SMS autofill
 * (autocomplete="one-time-code" on the first box).
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  invalid,
  disabled,
  autoFocus,
  label = "Verification code",
}: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (index: number) =>
    refs.current[Math.max(0, Math.min(length - 1, index))]?.focus();

  const setFrom = (index: number, input: string) => {
    const clean = input.replace(/\D/g, "");
    if (!clean) return;
    const next = (value.slice(0, index) + clean).slice(0, length);
    onChange(next);
    focus(next.length);
  };

  return (
    <div
      role="group"
      aria-label={label}
      className="flex justify-center gap-2 sm:gap-3"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          value={digit}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          maxLength={length}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const typed = event.target.value;
            // Typing over a filled box replaces its digit instead of appending.
            setFrom(
              index,
              digit && typed.length === 2
                ? typed.replace(digit, "") || digit
                : typed
            );
          }}
          onPaste={(event) => {
            event.preventDefault();
            setFrom(0, event.clipboardData.getData("text"));
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace") {
              event.preventDefault();
              if (digit) {
                onChange(value.slice(0, index) + value.slice(index + 1));
              } else if (index > 0) {
                onChange(value.slice(0, index - 1) + value.slice(index));
                focus(index - 1);
              }
            } else if (event.key === "ArrowLeft") {
              focus(index - 1);
            } else if (event.key === "ArrowRight") {
              focus(index + 1);
            }
          }}
          className={cn(
            "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 size-11 rounded-lg border text-center text-xl font-semibold shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50 sm:size-12",
            invalid && "border-destructive"
          )}
        />
      ))}
    </div>
  );
}
