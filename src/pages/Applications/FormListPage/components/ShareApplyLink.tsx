import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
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
 * banners (pilot D16), plus the status check link (D9). Most pilot institutes
 * have no website to embed a form. Re-admission (PRD 12 §4.5) has its own link,
 * shown once the institute has a re-admission form.
 */
export function ShareApplyLink({
  readmission = false,
}: {
  readmission?: boolean;
}) {
  const { me } = useAuth();
  const slug = me?.institute?.slug;
  const url = slug ? `${window.location.origin}/apply/${slug}` : "";
  const [qr, setQr] = useState("");
  const [showQr, setShowQr] = useState(false);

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

  const statusUrl = `${url}/status`;

  const copy = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it.");
    }
  };

  return (
    <section className="bg-card divide-y rounded-xl border">
      <LinkRow
        title="Online admission link"
        url={url}
        openLabel="Open form"
        onCopy={copy}
      >
        <Button
          size="sm"
          variant="outline"
          disabled={!qr}
          onClick={() => setShowQr(true)}
        >
          <IconQrcode />
          QR code
        </Button>
      </LinkRow>
      <LinkRow
        title="Application status check link"
        url={statusUrl}
        openLabel="Open page"
        onCopy={copy}
      />
      {readmission && (
        <LinkRow
          title="Re-admission link (current students)"
          url={`${url}/readmission`}
          openLabel="Open page"
          onCopy={copy}
        />
      )}
      <DialogShell
        open={showQr}
        onOpenChange={setShowQr}
        size="sm"
        title="Admission QR code"
        description="Print it for the notice board. Parents see the forms that are open right now."
        footer={
          <Button asChild>
            <a href={qr} download={`admission-qr-${slug}.png`}>
              <IconDownload />
              Download QR code
            </a>
          </Button>
        }
      >
        <img
          src={qr}
          alt="QR code for the admission form"
          className="mx-auto size-56 rounded-md border"
        />
      </DialogShell>
    </section>
  );
}

type LinkRowProps = {
  title: string;
  url: string;
  openLabel: string;
  onCopy: (url: string) => void;
  /** Extra buttons between Copy and Open. */
  children?: React.ReactNode;
};

function LinkRow({ title, url, openLabel, onCopy, children }: LinkRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p
          className="text-muted-foreground truncate font-mono text-sm"
          title={url}
        >
          {url}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => onCopy(url)}>
          <IconCopy />
          Copy link
        </Button>
        {children}
        <Button size="sm" variant="ghost" asChild>
          <a href={url} target="_blank" rel="noreferrer">
            <IconExternalLink />
            {openLabel}
          </a>
        </Button>
      </div>
    </div>
  );
}
