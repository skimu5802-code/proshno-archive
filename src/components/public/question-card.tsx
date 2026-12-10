import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FormatChip, type QuestionFormat } from "@/components/shared/format-chip";
import { formatBytes, formatDateBn } from "@/lib/format";
import { messages } from "@/lib/messages";

export interface QuestionCardData {
  slug: string;
  variant: string;
  courseCode: string;
  courseNameBn: string | null;
  courseNameEn: string | null;
  examYear: number;
  sessionLabel: string | null;
  examKind: "regular" | "improvement" | "special";
  publishedAt: string | null;
  formats: QuestionFormat[];
  pdfSizeBytes: string | null;
}

const EXAM_KIND_LABEL = {
  regular: messages.recent.examRegular,
  improvement: messages.recent.examImprovement,
  special: messages.recent.examSpecial,
} as const;

export function QuestionCard({ question }: { question: QuestionCardData }) {
  const title = question.courseNameBn ?? question.courseNameEn ?? question.courseCode;
  const publishedDate = question.publishedAt ? new Date(question.publishedAt) : null;
  const pdfSize = question.pdfSizeBytes ? formatBytes(BigInt(question.pdfSizeBytes)) : null;

  return (
    <Card interactive className="h-full py-0">
      <CardContent className="flex h-full flex-col gap-3 px-5 py-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            <span lang="en" className="font-latin tabular-nums">
              {question.courseCode}
            </span>
          </Badge>
          <Badge variant="neutral">
            <span lang="en" className="font-latin tabular-nums">
              {question.examYear}
            </span>
          </Badge>
          {question.sessionLabel ? (
            <Badge variant="neutral">
              <span lang="en" className="font-latin tabular-nums">
                {question.sessionLabel}
              </span>
            </Badge>
          ) : null}
          <Badge variant="warning">{EXAM_KIND_LABEL[question.examKind]}</Badge>
          {question.variant ? (
            <Badge variant="neutral">
              <span lang="en">{question.variant}</span>
            </Badge>
          ) : null}
        </div>

        <h3 className="line-clamp-2 text-h3 font-semibold text-text">
          <Link
            href={`/question/${question.slug}`}
            className="rounded-control transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {title}
          </Link>
        </h3>

        {question.courseNameBn && question.courseNameEn ? (
          <p lang="en" className="line-clamp-1 font-latin text-small text-text-muted">
            {question.courseNameEn}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {question.formats.map((format: QuestionFormat) => (
            <FormatChip key={format} format={format} />
          ))}
          {pdfSize ? (
            <span lang="en" className="font-latin text-caption tabular-nums text-text-muted">
              {pdfSize}
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-1">
          {publishedDate ? (
            <p className="flex items-center gap-1.5 text-caption text-text-muted">
              <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
              {messages.recent.publishedOn}{" "}
              <time dateTime={publishedDate.toISOString()}>{formatDateBn(publishedDate)}</time>
            </p>
          ) : null}
          <Button asChild size="md" className="w-full">
            <Link href={`/question/${question.slug}`}>
              {messages.recent.viewQuestion}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function QuestionCardSkeleton() {
  return (
    <Card className="h-full py-0" aria-hidden="true">
      <CardContent className="flex h-full flex-col gap-3 px-5 py-5">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-14 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <div className="mt-auto flex flex-col gap-3 pt-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-full" />
        </div>
      </CardContent>
    </Card>
  );
}
