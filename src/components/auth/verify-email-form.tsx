"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Field } from "@/components/auth/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getJson, postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { forgotPasswordSchema, type ForgotValues } from "@/lib/validators/auth";

export function VerifyEmailForm({ token, next }: { token: string | null; next?: string | null }) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");
  const [message, setMessage] = useState<string>(messages.authLayout.verifying);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { email: "" },
  });

  useEffect(() => {
    let active = true;
    if (!token) {
      // defer to next tick to avoid synchronous setState in effect
      setTimeout(() => {
        if (!active) return;
        setStatus("error");
        setMessage(messages.errors.invalidToken);
      }, 0);
      return;
    }
    void getJson<{ message: string }>(
      `/api/v1/auth/verify-email?token=${encodeURIComponent(token)}`,
    ).then((result) => {
      if (!active) {
        return;
      }
      setStatus(result.ok ? "done" : "error");
      setMessage(result.data?.message ?? result.error?.message ?? messages.errors.internal);
    });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (status !== "done") {
      return;
    }
    const timer = window.setTimeout(() => {
      router.push(next ?? "/account");
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [status, next, router]);

  const onResend = async (values: ForgotValues): Promise<void> => {
    setResendMessage(null);
    const result = await postJson<{ message: string }>("/api/v1/auth/resend-verification", values);
    setResendMessage(result.data?.message ?? result.error?.message ?? messages.errors.internal);
  };

  return (
    <div className="flex flex-col gap-4">
      {status === "loading" ? (
        <p role="status" className="flex items-center gap-2 text-body text-text">
          <Loader2 aria-hidden="true" className="size-5 animate-spin" />
          {message}
        </p>
      ) : status === "done" ? (
        <>
          <Alert>
            <CheckCircle2 aria-hidden="true" className="text-success" />
            <AlertDescription>
              {message} {messages.authLayout.verifySuccessRedirect}
            </AlertDescription>
          </Alert>
          <Link
            href={next ?? "/account"}
            className="inline-flex min-h-11 items-center text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {messages.form.backToLogin}
          </Link>
        </>
      ) : (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <form onSubmit={handleSubmit(onResend)} className="flex flex-col gap-4" noValidate>
        <Field
          id="resend-email"
          label={messages.form.email}
          error={errors.email ? messages.validation.email : undefined}
        >
          <Input
            id="resend-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby="resend-email-error"
            {...register("email")}
          />
        </Field>
        <Button
          type="submit"
          variant="secondary"
          disabled={isSubmitting}
          className="min-h-12 w-full"
        >
          {isSubmitting ? messages.form.loading : messages.form.resend}
        </Button>
        {resendMessage ? (
          <p role="status" className="text-small text-text-muted">
            {resendMessage}
          </p>
        ) : null}
      </form>
    </div>
  );
}
