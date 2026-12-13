import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { messages } from "@/lib/messages";

export default function DepartmentLoading() {
  return (
    <main className="container-page flex flex-1 flex-col gap-6 py-6" aria-busy="true">
      <p className="sr-only">{messages.departmentPage.loading}</p>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex items-start gap-4">
          <Skeleton className="size-16 shrink-0 rounded-control" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-8 w-48 max-w-full" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-28 rounded-control" />
          <Skeleton className="h-11 w-28 rounded-control" />
          <Skeleton className="h-11 w-28 rounded-control" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-7 w-52" />
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <li key={index}>
                <Card className="h-full py-0">
                  <CardContent className="flex flex-col gap-2 px-5 py-5">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-4 w-36" />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
