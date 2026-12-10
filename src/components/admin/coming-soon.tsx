import Link from "next/link";
import { Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { messages } from "@/lib/messages";

export function ComingSoon() {
  return (
    <EmptyState
      icon={<Clock3 aria-hidden="true" />}
      title={messages.adminCommon.comingSoonTitle}
      description={messages.adminCommon.comingSoonBody}
      action={
        <Button asChild>
          <Link href="/admin">{messages.adminCommon.comingSoonBack}</Link>
        </Button>
      }
    />
  );
}
