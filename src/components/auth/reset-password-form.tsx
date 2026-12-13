"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Field } from "@/components/auth/field";
import { PasswordInput } from "@/components/auth/password-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { resetPasswordSchema, type ResetValues } from "@/lib/validators/auth";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { token: token ?? "", password: "" },
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const confirmValue = useWatch({ control, name: "confirmPassword" }) ?? "";
  const passwordsMismatch = Boolean(
    passwordValue && confirmValue && passwordValue !== confirmValue,
  );

  const onSubmit = async (values: ResetValues): Promise<void> => {
    setResultMessage(null);
    if (!token) {
      setResultMessage(messages.errors.invalidToken);
      return;
    }
    if (values.password !== values.confirmPassword) {
      setFocus("confirmPassword");
      return;
    }
    const result = await postJson<{ message: string }>("/api/v1/auth/password-reset/confirm", {
      token,
      password: values.password,
    });
    if (!result.ok) {
      setResultMessage(result.error?.message ?? messages.errors.internal);
      return;
    }
    setDone(true);
    setResultMessage(result.data?.message ?? messages.auth.passwordResetDone);
  };

  if (!token) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>
            {messages.authLayout.tokenExpiredTitle}। {messages.validation.token}
          </AlertDescription>
        </Alert>
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {messages.authLayout.requestNewLink}
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <CheckCircle2 aria-hidden="true" className="text-success" />
          <AlertDescription>{resultMessage ?? messages.auth.passwordResetDone}</AlertDescription>
        </Alert>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {messages.form.backToLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      {resultMessage ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{resultMessage}</AlertDescription>
        </Alert>
      ) : null}
      <Field
        id="new-password"
        label={messages.form.newPassword}
        error={errors.password ? messages.validation.password : undefined}
      >
        <PasswordInput
          id="new-password"
          autoComplete="new-password"
          capsLockHintId="new-password-caps-lock"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={
            errors.password ? "new-password-error new-password-caps-lock" : "new-password-caps-lock"
          }
          {...register("password")}
        />
      </Field>
      <Field
        id="confirm-password"
        label={messages.authLayout.confirmPassword}
        error={passwordsMismatch ? messages.authLayout.passwordsMismatch : undefined}
      >
        <PasswordInput
          id="confirm-password"
          autoComplete="new-password"
          capsLockHintId="confirm-password-caps-lock"
          aria-invalid={passwordsMismatch}
          aria-describedby={
            passwordsMismatch
              ? "confirm-password-error confirm-password-caps-lock"
              : "confirm-password-caps-lock"
          }
          {...register("confirmPassword")}
        />
      </Field>
      <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full">
        {isSubmitting ? messages.form.loading : messages.form.resetSubmit}
      </Button>
    </form>
  );
}
