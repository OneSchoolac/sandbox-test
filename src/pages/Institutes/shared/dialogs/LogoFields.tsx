import Button from "@/components/common/Button";
import { cn } from "@/lib/utils";
import { toneClass, type Tone } from "@/lib/tones";
import { IconUpload } from "@tabler/icons-react";
import { useId, useRef, useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import { uploadFile } from "@/api/services/platformService";

const MAX_BYTES = 2 * 1024 * 1024;

/** An uploaded logo: preview URL + the file id the API attaches. */
export type Logo = { url: string; fileId: string };

/**
 * Check the file here for a fast answer, then upload it (docs/adr/0005). The
 * server checks again from the file's bytes; its message is toasted on failure.
 */
async function readLogo(
  file: File | undefined,
  onChange: (logo: Logo) => void,
  setBusy: (busy: boolean) => void,
  instituteId?: string
) {
  if (!file) return;
  if (!/^image\/(png|jpe?g)$/.test(file.type)) {
    toast.error("Choose a PNG or JPG image");
    return;
  }
  if (file.size > MAX_BYTES) {
    toast.error("The logo must be 2 MB or smaller");
    return;
  }
  setBusy(true);
  try {
    const uploaded = await uploadFile(file, "institute_logo", instituteId);
    // The local preview avoids waiting on the signed URL.
    onChange({ url: URL.createObjectURL(file), fileId: uploaded.id });
  } catch (err) {
    toast.error(errorMessage(err));
  } finally {
    setBusy(false);
  }
}

type LogoProps = {
  value?: string;
  onChange: (logo: Logo | undefined) => void;
  /** Set when editing an existing institute; omitted in Add institute. */
  instituteId?: string;
};

/** Edit info (01.10): current logo or initials, Replace / Remove. */
export function LogoPicker({
  value,
  onChange,
  instituteId,
  initials,
  tone,
}: LogoProps & { initials: string; tone: Tone }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex items-center gap-4">
      {value ? (
        <img
          src={value}
          alt="Institute logo"
          className="size-14 rounded-xl border object-cover"
        />
      ) : (
        <span
          className={cn(
            "flex size-14 items-center justify-center rounded-xl text-lg font-semibold",
            toneClass[tone]
          )}
        >
          {initials}
        </span>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) =>
          readLogo(event.target.files?.[0], onChange, setBusy, instituteId)
        }
      />
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        <IconUpload />
        {busy ? "Uploading…" : value ? "Replace logo" : "Upload logo"}
      </Button>
      {value && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => onChange(undefined)}
        >
          Remove
        </Button>
      )}
    </div>
  );
}

/** Add institute (01.04): click or drop a file. */
export function LogoDropzone({ value, onChange, instituteId }: LogoProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold">Logo</span>
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          readLogo(event.dataTransfer.files[0], onChange, setBusy, instituteId);
        }}
        className={cn(
          "border-ring/40 bg-ring/5 has-[:focus-visible]:ring-ring/50 flex cursor-pointer items-center gap-4 rounded-lg border border-dashed p-4 has-[:focus-visible]:ring-[3px]",
          dragging && "bg-ring/10"
        )}
      >
        {value ? (
          <img
            src={value}
            alt="Logo preview"
            className="size-10 rounded-lg border object-cover"
          />
        ) : (
          <span className="bg-card text-ring flex size-10 shrink-0 items-center justify-center rounded-lg shadow-xs">
            <IconUpload className="size-5" />
          </span>
        )}
        <span className="grid gap-0.5">
          <span className="text-sm font-semibold">
            <span className="text-ring">
              {busy
                ? "Uploading…"
                : value
                  ? "Choose another file"
                  : "Click to upload"}
            </span>{" "}
            or drag a file here
          </span>
          <span className="text-muted-foreground text-xs">
            Square PNG or JPG, up to 2 MB. Shown on result sheets and notices.
          </span>
        </span>
        <input
          id={inputId}
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          disabled={busy}
          onChange={(event) =>
            readLogo(event.target.files?.[0], onChange, setBusy, instituteId)
          }
        />
      </label>
    </div>
  );
}
