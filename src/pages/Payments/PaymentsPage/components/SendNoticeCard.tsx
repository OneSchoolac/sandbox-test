import { ChipGroup, type ChipOption } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { Label } from "@/components/common/Label";
import Tabs from "@/components/common/Tabs";
import TabsList from "@/components/common/Tabs/TabsList";
import TabsTrigger from "@/components/common/Tabs/TabsTrigger";
import { Textarea } from "@/components/common/Textarea";
import { IconCheck, IconSend } from "@tabler/icons-react";
import { useId, useState } from "react";
import { defaultNoticeMessage } from "../data";
import { smsParts } from "../meta";
import type { NoticeChannel, NoticeType } from "../type";

const channelOptions: ChipOption<NoticeChannel>[] = [
  {
    value: "email",
    label: (
      <>
        <IconCheck className="size-3.5" /> Email
      </>
    ),
  },
  {
    value: "sms",
    label: (
      <>
        <IconCheck className="size-3.5" /> SMS
      </>
    ),
  },
];

type SendNoticeCardProps = {
  recipients: number;
  /** Opens the confirm step (Figma 04.04). */
  onSend: (notice: {
    type: NoticeType;
    channels: NoticeChannel[];
    message: string;
  }) => void;
};

export function SendNoticeCard({ recipients, onSend }: SendNoticeCardProps) {
  const messageId = useId();
  const [type, setType] = useState<NoticeType>("reminder");
  const [channels, setChannels] = useState<NoticeChannel[]>(["email", "sms"]);
  const [message, setMessage] = useState(defaultNoticeMessage);

  return (
    <Card className="gap-5 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Send notice</CardTitle>
        <CardDescription>
          To the principal and admin of the {recipients} institutes ticked below
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Tabs
          value={type}
          onValueChange={(value) => setType(value as NoticeType)}
        >
          <TabsList className="h-10 w-full p-1">
            <TabsTrigger value="reminder" className="font-semibold">
              Payment reminder
            </TabsTrigger>
            <TabsTrigger value="urgent" className="font-semibold">
              Urgent notice
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">Send by</span>
          <ChipGroup
            type="multiple"
            aria-label="Send by"
            value={channels}
            onValueChange={setChannels}
            // Show the check only on selected chips.
            className="[&_[data-state=off]_svg]:hidden"
            options={channelOptions}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={messageId} className="font-semibold">
            Message
          </Label>
          <Textarea
            id={messageId}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            className="field-sizing-content min-h-24 resize-none text-sm"
          />
          <p className="text-muted-foreground text-xs">
            {message.length} characters
            {channels.includes("sms") &&
              ` · SMS uses ${smsParts(message.length)} part(s)`}
          </p>
        </div>

        <Button
          size="lg"
          className="w-full"
          disabled={
            recipients === 0 || channels.length === 0 || !message.trim()
          }
          onClick={() => onSend({ type, channels, message: message.trim() })}
        >
          <IconSend />
          Send to {recipients} institutes
        </Button>
      </CardContent>
    </Card>
  );
}
