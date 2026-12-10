import { CheckCircle2, Circle, CircleSlash, Clock3, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

export type QuestionStatus = "draft" | "in_review" | "published" | "rejected" | "unpublished";

const STATUS_CONFIG = {
  draft: { variant: "neutral", Icon: Circle },
  in_review: { variant: "warning", Icon: Clock3 },
  published: { variant: "success", Icon: CheckCircle2 },
  rejected: { variant: "danger", Icon: XCircle },
  unpublished: { variant: "neutral", Icon: CircleSlash },
} as const;

export function StatusBadge({
  status,
  className,
}: {
  status: QuestionStatus;
  className?: string;
}) {
  const { variant, Icon } = STATUS_CONFIG[status];
  return (
    <Badge
      variant={variant}
      className={cn(status === "unpublished" && "border-dashed", className)}
    >
      <Icon aria-hidden="true" />
      {messages.status[status]}
    </Badge>
  );
}
