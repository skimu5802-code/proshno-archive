import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DownloadButton } from "@/components/public/download-button";
import { FormatChip, type QuestionFormat } from "@/components/shared/format-chip";
import { formatBytes } from "@/lib/format";
import { messages } from "@/lib/messages";
import { questionPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type ExamKind = "regular" | "improvement" | "special";

const KIND_VARIANT = {
  regular: "neutral",
  improvement: "warning",
  special: "primary",
} as const;

export interface QuestionRowData {
  slug: string;
  variant: string;
  examYear: number;
  sessionLabel: string | null;
  examKind: ExamKind;
  formats: QuestionFormat[];
  pdfSizeBytes: string | null;
}

export function QuestionRow({
  question,
  downloadState,
}: {
  question: QuestionRowData;
  downloadState?: "guest" | "unverified" | "ready" | "pending" | "done" | "limit" | "error";
}) {
  const pdfSize = question.pdfSizeBytes ? formatBytes(BigInt(question.pdfSizeBytes)) : null;

  return (
    <Card interactive className="relative py-0">
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
        <div className="flex items-center gap-3 sm:w-40 sm:shrink-0">
          <p lang="en" className="font-latin text-h2 font-bold tabular-nums text-text">
            {question.examYear}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={KIND_VARIANT[question.examKind]}>
              {messages.examKind[question.examKind]}
            </Badge>
            {question.sessionLabel ? (
              <Badge variant="neutral">
                <span lang="en" className="font-latin tabular-nums">
                  {question.sessionLabel}
                </span>
              </Badge>
            ) : null}
            {question.variant ? (
              <Badge variant="neutral">
                <span lang="en">{question.variant}</span>
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-1">
          {question.formats.map((format) => (
            <FormatChip key={format} format={format} />
          ))}
          {pdfSize ? (
            <span lang="en" className="font-latin text-caption tabular-nums text-text-muted">
              {pdfSize}
            </span>
          ) : null}
        </div>

        <DownloadButton
          state={downloadState ?? "guest"}
          slug={question.slug}
          sizeBytes={question.pdfSizeBytes}
          className="w-full justify-center sm:w-auto sm:shrink-0"
        />
      </div>
      <Link
        href={questionPath(question.slug)}
        aria-label={`${question.examYear} — ${messages.coursePage.questionsTitle}`}
        className="absolute inset-0 rounded-card focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      />
    </Card>
  );
}

export function QuestionRowSkeleton() {
  return (
    <Card className="py-0" aria-hidden="true">
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
        <Skeleton className="h-8 w-24 shrink-0" />
        <div className="flex flex-1 flex-wrap gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-10 w-full sm:w-44" />
      </div>
    </Card>
  );
}

export function yearHeadingClassName(className?: string): string {
  return cn(
    "sticky top-14 z-10 -mx-1 bg-bg px-1 py-2 text-h3 font-bold text-text lg:top-16",
    className,
  );
}
