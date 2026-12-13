import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { coursePath } from "@/lib/routes";

export interface CourseCardData {
  code: string;
  slug: string;
  nameBn: string | null;
  nameEn: string | null;
  credit: string | null;
  questionCount: number;
  latestExamYear: number | null;
}

export function CourseCard({ course }: { course: CourseCardData }) {
  const title = course.nameBn ?? course.nameEn ?? course.code;

  return (
    <Card interactive className="relative h-full py-0">
      <CardContent className="flex h-full flex-col gap-2 px-5 py-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            <span lang="en" className="font-latin tabular-nums">
              {course.code}
            </span>
          </Badge>
          {course.credit ? (
            <Badge variant="neutral">
              {course.credit} {messages.programYearPage.creditLabel}
            </Badge>
          ) : null}
        </div>

        <h3 className="line-clamp-2 text-h3 font-semibold text-text">
          <Link
            href={coursePath(course.code)}
            className="rounded-control transition-colors after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {title}
          </Link>
        </h3>

        {course.nameBn && course.nameEn ? (
          <p lang="en" className="line-clamp-1 font-latin text-small text-text-muted">
            {course.nameEn}
          </p>
        ) : null}

        <p className="mt-auto flex items-center gap-1.5 pt-1 text-small text-text-muted">
          <span>
            {formatNumberBn(course.questionCount)}টি {messages.programYearPage.questionsCount}
            {course.latestExamYear ? (
              <>
                {" · "}
                {messages.programYearPage.latestYearPrefix}{" "}
                <span lang="en" className="font-latin tabular-nums">
                  {course.latestExamYear}
                </span>
              </>
            ) : null}
          </span>
          <ChevronRight aria-hidden="true" className="ml-auto size-5 shrink-0 text-text-muted" />
        </p>
      </CardContent>
    </Card>
  );
}

export function CourseCardSkeleton() {
  return (
    <Card className="h-full py-0" aria-hidden="true">
      <CardContent className="flex h-full flex-col gap-2 px-5 py-5">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="mt-auto pt-1">
          <Skeleton className="h-4 w-28" />
        </div>
      </CardContent>
    </Card>
  );
}
