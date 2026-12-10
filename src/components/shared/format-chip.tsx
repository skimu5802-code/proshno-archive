import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { messages } from "@/lib/messages";

export type QuestionFormat = "pdf" | "docx" | "md";

const FORMAT_VARIANT = {
  pdf: "danger",
  docx: "primary",
  md: "success",
} as const;

export function FormatChip({ format }: { format: QuestionFormat }) {
  return (
    <Badge variant={FORMAT_VARIANT[format]}>
      <FileText aria-hidden="true" />
      <span lang="en">{messages.format[format]}</span>
    </Badge>
  );
}
