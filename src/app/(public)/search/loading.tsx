import { QuestionCardSkeleton } from "@/components/public/question-card";
import { Skeleton } from "@/components/ui/skeleton";
import { messages } from "@/lib/messages";

export default function SearchLoading() {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6" aria-busy="true">
      <p className="sr-only">{messages.searchPage.loading}</p>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-5 w-64 max-w-full" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <div className="hidden flex-col gap-4 lg:flex">
            <Skeleton className="h-6 w-24" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-11 w-24 rounded-full" />
              <Skeleton className="h-11 w-24 rounded-full" />
              <Skeleton className="h-11 w-24 rounded-full" />
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <Skeleton className="h-12 w-full rounded-control" />
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <li key={index}>
                  <QuestionCardSkeleton />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
