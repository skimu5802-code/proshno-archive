import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { DepartmentMonogram } from "@/components/admin/department-monogram";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";

export interface DepartmentTileData {
  slug: string;
  nameBn: string;
  nameEn: string;
  code: string;
  facultySortOrder: number | null;
  questionCount: number;
}

export function DepartmentTile({ department }: { department: DepartmentTileData }) {
  return (
    <Card interactive className="h-full py-0">
      <CardContent className="flex h-full items-center gap-3 px-4 py-4">
        <DepartmentMonogram
          nameBn={department.nameBn}
          code={department.code}
          facultySortOrder={department.facultySortOrder}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold text-text">
            <Link
              href={`/department/${department.slug}`}
              className="rounded-control transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {department.nameBn}
            </Link>
          </span>
          <span lang="en" className="block truncate font-latin text-small text-text-muted">
            {department.nameEn}
          </span>
          <span className="mt-0.5 block text-caption text-text-muted">
            {formatNumberBn(department.questionCount)} {messages.home.questionCount}
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-text-muted" />
      </CardContent>
    </Card>
  );
}

export function DepartmentTileSkeleton() {
  return (
    <Card className="h-full py-0" aria-hidden="true">
      <CardContent className="flex h-full items-center gap-3 px-4 py-4">
        <Skeleton className="size-12 shrink-0 rounded-control" />
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-16" />
        </span>
        <Skeleton className="size-5 shrink-0 rounded-full" />
      </CardContent>
    </Card>
  );
}
