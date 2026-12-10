import { Wrench } from "lucide-react";
import { messages } from "@/lib/messages";
import { getMaintenanceMessage } from "@/server/services/settings-service";

export async function MaintenanceBanner() {
  const message = await getMaintenanceMessage();

  if (!message) {
    return null;
  }

  return (
    <div
      role="status"
      className="border-b border-warning/30 bg-warning-soft px-4 py-2 text-center text-small text-warning"
    >
      <span className="inline-flex items-center gap-2">
        <Wrench aria-hidden="true" className="size-4 shrink-0" />
        <span>
          <strong className="font-semibold">{messages.system.maintenanceTitle}।</strong> {message}
        </span>
      </span>
    </div>
  );
}
