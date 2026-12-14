import Button from "@/components/common/Button";
import { cn } from "@/lib/utils";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

type CopyButtonProps = {
  value: string;
  /** What is copied, for the screen-reader label and toast ("Mobile no."). */
  label: string;
  className?: string;
};

/** Small icon button that copies `value` to the clipboard. */
export function CopyButton({ value, label, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it.");
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-slot="copy-button"
      className={cn(
        "text-muted-foreground hover:text-foreground size-7",
        className
      )}
      title={`Copy ${label.toLowerCase()}`}
      onClick={copy}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span className="sr-only">Copy {label.toLowerCase()}</span>
    </Button>
  );
}
