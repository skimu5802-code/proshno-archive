import { CourseCardSkeleton } from "@/components/public/course-card";
import { Skeleton } from "@/components/ui/skeleton";
import { messages } from "@/lib/messages";

export default function ProgramYearLoading() {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6" aria-busy="true">
      <p className="sr-only">{messages.programYearPage.loading}</p>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-5 w-32" />
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-12 w-full max-w-md rounded-control" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-11 w-16 rounded-full" />
            <Skeleton className="h-11 w-16 rounded-full" />
            <Skeleton className="h-11 w-16 rounded-full" />
          </div>
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <li key={index}>
              <CourseCardSkeleton />
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
