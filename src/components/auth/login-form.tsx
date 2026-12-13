"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AlertCircle } from "lucide-react";
import { Field } from "@/components/auth/field";
import { PasswordInput } from "@/components/auth/password-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { loginSchema, type LoginValues } from "@/lib/validators/auth";
import { twoFactorCodeSchema, type CodeValues } from "@/lib/validators/two-factor";

export function LoginForm({
  next,
  googleEnabled,
}: {
  next: string | null;
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });
  const codeForm = useForm<CodeValues>({
    resolver: zodResolver(twoFactorCodeSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { code: "" },
  });

  const redirect = (): void => router.push(next ?? "/account");

  const onSubmit = async (values: LoginValues): Promise<void> => {
    setFormError(null);
    const result = await postJson<{ requiresTwoFactor?: boolean }>("/api/v1/auth/login", values);
    if (!result.ok) {
      setFormError(result.error?.message ?? messages.errors.internal);
      setFocus("password");
      return;
    }
    if (result.data?.requiresTwoFactor) {
      setNeedsCode(true);
      return;
    }
    redirect();
  };

  const onSubmitCode = async (values: CodeValues): Promise<void> => {
    setFormError(null);
    const result = await postJson("/api/v1/auth/2fa/verify", values);
    if (!result.ok) {
      setFormError(result.error?.message ?? messages.errors.internal);
      return;
    }
    redirect();
  };

  if (needsCode) {
    return (
      <form
        onSubmit={codeForm.handleSubmit(onSubmitCode)}
        className="flex flex-col gap-4"
        noValidate
      >
        {formError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}
        <Field
          id="code"
          label={messages.auth.twoFactorCode}
          error={codeForm.formState.errors.code ? messages.validation.code : undefined}
        >
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-invalid={Boolean(codeForm.formState.errors.code)}
            aria-describedby="code-error"
            {...codeForm.register("code")}
          />
        </Field>
        <Button
          type="submit"
          disabled={codeForm.formState.isSubmitting}
          className="min-h-12 w-full"
        >
          {codeForm.formState.isSubmitting ? messages.form.loading : messages.auth.twoFactorSubmit}
        </Button>
      </form>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        {formError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}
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
        <Field
          id="password"
          label={messages.form.password}
          error={errors.password ? messages.validation.password : undefined}
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            capsLockHintId="password-caps-lock"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "password-error password-caps-lock" : "password-caps-lock"
            }
            {...register("password")}
          />
        </Field>
        <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full">
          {isSubmitting ? messages.form.loading : messages.form.loginSubmit}
        </Button>
        <Link href="/forgot-password" className="text-small text-primary">
          {messages.form.forgotLink}
        </Link>
      </form>
      {googleEnabled ? (
        <>
          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            <span className="text-small text-text-muted">{messages.authLayout.orDivider}</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button asChild variant="secondary" className="min-h-12 w-full">
            <a href="/api/v1/auth/google" lang="en">
              {messages.form.google}
            </a>
          </Button>
        </>
      ) : null}
      <p className="text-small text-text-muted">
        {messages.form.needAccount}{" "}
        <Link href="/signup" className="font-medium text-primary">
          {messages.nav.signup}
        </Link>
      </p>
    </>
  );
}
