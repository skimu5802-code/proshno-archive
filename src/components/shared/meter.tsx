import { formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

export function Meter({
  todayCount,
  dailyLimit,
}: {
  todayCount: number;
  dailyLimit: number | null;
}) {
  if (dailyLimit === null) {
    return (
      <p className="text-small text-text-muted" role="status">
        {messages.accountTabs.todayDownloads}: {formatNumberBn(todayCount)} /{" "}
        {messages.accountTabs.unlimited}
      </p>
    );
  }

  const percent = Math.min(100, Math.round((todayCount / dailyLimit) * 100));
  const toneClass =
    percent >= 100 ? "bg-danger" : percent >= 80 ? "bg-warning" : "bg-primary";

  return (
    <div className="flex flex-col gap-1">
      <p className="text-small text-text-muted">
        {messages.accountTabs.todayDownloads}: {formatNumberBn(todayCount)}/
        {formatNumberBn(dailyLimit)}
      </p>
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={dailyLimit}
        aria-valuenow={todayCount}
        aria-label={messages.accountTabs.todayDownloads}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className={cn("h-full rounded-full transition-[width]", toneClass)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
