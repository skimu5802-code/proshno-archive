import { QuestionCardSkeleton } from "@/components/public/question-card";
import { messages } from "@/lib/messages";
import { RECENT_PAGE_SIZE } from "@/server/validators/public-question";

export default function RecentLoading() {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6" aria-busy="true">
      <p className="sr-only">{messages.recent.loading}</p>
      <div className="flex flex-col gap-2" aria-hidden="true">
        <div className="h-9 w-48 animate-pulse rounded-control bg-surface-2" />
        <div className="h-5 w-72 max-w-full animate-pulse rounded-control bg-surface-2" />
      </div>
      <div className="flex flex-wrap gap-2" aria-hidden="true">
        <div className="h-11 w-32 animate-pulse rounded-full bg-surface-2" />
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: RECENT_PAGE_SIZE }).map((_, index) => (
          <li key={index}>
            <QuestionCardSkeleton />
          </li>
        ))}
      </ul>
    </main>
  );
}
