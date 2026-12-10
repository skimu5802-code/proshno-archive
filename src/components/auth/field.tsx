import type { ReactNode } from "react";
import { FormError } from "@/components/ui/form-error";
import { Label } from "@/components/ui/label";

export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <FormError id={`${id}-error`} message={error} />
    </div>
  );
}
