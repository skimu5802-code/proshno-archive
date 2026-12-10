import { AlertCircle } from "lucide-react";

export function FormError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} role="alert" className="mt-1 flex items-center gap-2 text-small text-danger">
      <AlertCircle aria-hidden="true" className="size-4" />
      {message}
    </p>
  );
}
