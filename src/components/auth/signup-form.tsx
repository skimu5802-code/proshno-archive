"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Field } from "@/components/auth/field";
import { PasswordInput } from "@/components/auth/password-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson } from "@/lib/api-client";
import { formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { signupSchema, type SignupValues } from "@/lib/validators/auth";

function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(4, Math.max(1, score)) as 0 | 1 | 2 | 3 | 4;
}

const STRENGTH_LABEL = [
  "",
  messages.authLayout.passwordStrengthWeak,
  messages.authLayout.passwordStrengthFair,
  messages.authLayout.passwordStrengthGood,
  messages.authLayout.passwordStrengthStrong,
] as const;

const STRENGTH_BAR_CLASS = [
  "bg-surface-2",
  "bg-danger",
  "bg-warning",
  "bg-primary",
  "bg-success",
] as const;

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [doneEmail, setDoneEmail] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { name: "", email: "", phone: undefined, password: "" },
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const strength = passwordStrength(passwordValue);

  useEffect(() => {
    if (!done || resendIn <= 0) {
      return;
    }
    const timer = window.setTimeout(() => setResendIn((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [done, resendIn]);

  const onSubmit = async (values: SignupValues): Promise<void> => {
    setFormError(null);
    const result = await postJson<{ message: string }>("/api/v1/auth/signup", values);
    if (!result.ok) {
      setFormError(result.error?.message ?? messages.errors.internal);
      setFocus("email");
      return;
    }
    setDone(result.data?.message ?? messages.auth.signupDone);
    setDoneEmail(values.email);
    setResendIn(60);
  };

  const onResend = async (): Promise<void> => {
    setResendMessage(null);
    const result = await postJson<{ message: string }>("/api/v1/auth/resend-verification", {
      email: doneEmail,
    });
    setResendMessage(result.data?.message ?? result.error?.message ?? messages.errors.internal);
    if (result.ok) {
      setResendIn(60);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <CheckCircle2 aria-hidden="true" className="text-success" />
          <AlertDescription>
            {done} {messages.form.checkInbox}
          </AlertDescription>
        </Alert>
        {resendMessage ? (
          <p role="status" className="text-small text-text-muted">
            {resendMessage}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={resendIn > 0}
            onClick={() => void onResend()}
          >
            {resendIn > 0
              ? `${messages.authLayout.resendIn} ${formatNumberBn(resendIn)}`
              : messages.form.resend}
          </Button>
          <button
            type="button"
            onClick={() => {
              reset({ name: "", email: doneEmail, phone: undefined, password: "" });
              setDone(null);
              setResendMessage(null);
              setResendIn(0);
            }}
            className="inline-flex min-h-11 items-center rounded-control text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {messages.authLayout.changeEmail}
          </button>
        </div>
      </div>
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
          id="name"
          label={messages.form.name}
          error={errors.name ? messages.validation.name : undefined}
        >
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby="name-error"
            {...register("name")}
          />
        </Field>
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
          id="phone"
          label={messages.form.phone}
          error={errors.phone ? messages.validation.phone : undefined}
        >
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby="phone-error"
            {...register("phone")}
          />
        </Field>
        <div className="flex flex-col gap-2">
          <Field
            id="password"
            label={messages.form.password}
            error={errors.password ? messages.validation.password : undefined}
          >
            <PasswordInput
              id="password"
              autoComplete="new-password"
              capsLockHintId="password-caps-lock"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "password-error password-caps-lock" : "password-caps-lock"
              }
              {...register("password")}
            />
          </Field>
          {passwordValue ? (
            <div className="flex flex-col gap-1" aria-live="polite">
              <div className="flex gap-1" aria-hidden="true">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    className={`h-1.5 flex-1 rounded-full ${level <= strength ? STRENGTH_BAR_CLASS[strength] : "bg-surface-2"}`}
                  />
                ))}
              </div>
              <p className="text-caption text-text-muted">
                {messages.form.password}: {STRENGTH_LABEL[strength]}
              </p>
            </div>
          ) : null}
        </div>
        <p className="text-caption text-text-muted">{messages.authLayout.termsAgree}</p>
        <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full">
          {isSubmitting ? messages.form.loading : messages.form.signupSubmit}
        </Button>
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
        {messages.form.haveAccount}{" "}
        <Link href="/login" className="font-medium text-primary">
          {messages.nav.login}
        </Link>
      </p>
    </>
  );
}
