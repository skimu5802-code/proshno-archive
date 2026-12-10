"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { forgotPasswordSchema, type ForgotValues } from "@/lib/validators/auth";

export function ForgotPasswordForm() {
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotValues): Promise<void> => {
    setResultMessage(null);
    const result = await postJson<{ message: string }>("/api/v1/auth/password-reset/request", values);
    setResultMessage(result.data?.message ?? result.error?.message ?? messages.errors.internal);
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Field
          id="email"
          label={messages.form.email}
          error={errors.email ? messages.validation.email : undefined}
        >
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby="email-error"
            {...register("email")}
          />
        </Field>
        <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full">
          {isSubmitting ? messages.form.loading : messages.form.forgotSubmit}
        </Button>
      </form>
      {resultMessage ? (
        <p role="status" className="text-small text-text-muted">
          {resultMessage}
          {resultMessage === messages.auth.passwordResetSent ? ` ${messages.form.checkInbox}` : ""}
        </p>
      ) : null}
      <Link href="/login" className="text-small text-primary">
        {messages.form.backToLogin}
      </Link>
    </div>
  );
}
