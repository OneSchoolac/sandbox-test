import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { useAuth } from "@/hooks/useAuth";
import {
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconQrcode,
} from "@tabler/icons-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

/**
 * The institute's public admission link and a QR code for notice boards and
 * banners (pilot D16). Most pilot institutes have no website to embed a form.
 */
export function ShareApplyLink() {
  const { me } = useAuth();
  const slug = me?.institute?.slug;
  const url = slug ? `${window.location.origin}/apply/${slug}` : "";
  const [qr, setQr] = useState("");

  useEffect(() => {
    if (!url) return;
    let live = true;
    QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: "M" })
      .then((data) => live && setQr(data))
      .catch(() => live && setQr(""));
    return () => {
      live = false;
    };
  }, [url]);

  if (!slug) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it.");
    }
  };

  return (
    <section className="bg-card flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center">
      {qr ? (
        <img
          src={qr}
          alt="QR code for the admission form"
          className="size-28 shrink-0 self-center rounded-md border sm:self-auto"
        />
      ) : (
        <span className="bg-muted flex size-28 shrink-0 items-center justify-center self-center rounded-md sm:self-auto">
          <IconQrcode className="text-muted-foreground size-10" />
        </span>
      )}
      <div className="grid min-w-0 flex-1 gap-3">
        <div className="grid gap-1">
          <h2 className="font-semibold">Online admission link</h2>
          <p className="text-muted-foreground text-sm">
            Share it with parents, or print the QR code for the notice board.
            Parents see the forms that are open right now.
          </p>
        </div>
        <Input
          readOnly
          value={url}
          aria-label="Admission link"
          onFocus={(event) => event.target.select()}
          className="font-mono text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={copy}>
            <IconCopy />
            Copy link
          </Button>
          {qr && (
            <Button size="sm" variant="outline" asChild>
              <a href={qr} download={`admission-qr-${slug}.png`}>
                <IconDownload />
                Download QR code
              </a>
            </Button>
          )}
          <Button size="sm" variant="ghost" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <IconExternalLink />
              Open form
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
