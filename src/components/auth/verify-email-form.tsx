"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getJson, postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { forgotPasswordSchema, type ForgotValues } from "@/lib/validators/auth";

export function VerifyEmailForm({ token }: { token: string | null }) {
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");
  const [message, setMessage] = useState<string>(messages.form.loading);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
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

  const onResend = async (values: ForgotValues): Promise<void> => {
    setResendMessage(null);
    const result = await postJson<{ message: string }>("/api/v1/auth/resend-verification", values);
    setResendMessage(result.data?.message ?? result.error?.message ?? messages.errors.internal);
  };

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className={`text-body ${status === "error" ? "text-danger" : "text-text"}`}>
        {message}
      </p>
      {status === "done" ? (
        <Link href="/login" className="text-small text-primary">
          {messages.form.backToLogin}
        </Link>
      ) : null}
      <form onSubmit={handleSubmit(onResend)} className="flex flex-col gap-4">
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
        <Button type="submit" variant="secondary" disabled={isSubmitting} className="min-h-12 w-full">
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
