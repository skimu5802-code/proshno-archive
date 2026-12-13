import { Skeleton } from "@/components/ui/skeleton";
import { messages } from "@/lib/messages";

export default function QuestionLoading() {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6" aria-busy="true">
      <p className="sr-only">{messages.questionPage.loading}</p>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <Skeleton className="h-6 w-64 max-w-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-80 max-w-full" />
          <Skeleton className="h-5 w-48" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-8">
            <Skeleton className="h-64 w-full rounded-card" />
            <Skeleton className="h-40 w-full rounded-card" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-56 w-full rounded-card" />
          </div>
        </div>
      </div>
    </main>
  );
}
