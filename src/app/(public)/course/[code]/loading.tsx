import { QuestionRowSkeleton } from "@/components/public/question-row";
import { Skeleton } from "@/components/ui/skeleton";
import { messages } from "@/lib/messages";

export default function CourseLoading() {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6" aria-busy="true">
      <p className="sr-only">{messages.coursePage.loading}</p>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-5 w-48" />
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-8">
            <div className="flex gap-2">
              <Skeleton className="h-11 w-16 rounded-full" />
              <Skeleton className="h-11 w-20 rounded-full" />
              <Skeleton className="h-11 w-20 rounded-full" />
            </div>
            <ul className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <li key={index}>
                  <QuestionRowSkeleton />
                </li>
              ))}
            </ul>
          </div>
          <div className="hidden flex-col gap-4 lg:col-span-4 lg:flex">
            <Skeleton className="h-48 w-full rounded-card" />
          </div>
        </div>
      </div>
    </main>
  );
}
