"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { signupSchema, type SignupValues } from "@/lib/validators/auth";

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", phone: undefined, password: "" },
  });

  const onSubmit = async (values: SignupValues): Promise<void> => {
    setFormError(null);
    const result = await postJson<{ message: string }>("/api/v1/auth/signup", values);
    if (!result.ok) {
      setFormError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setDone(result.data?.message ?? messages.auth.signupDone);
  };

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-body text-success">
          {done}
        </p>
        <p className="text-small text-text-muted">{messages.form.checkInbox}</p>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Field id="name" label={messages.form.name} error={errors.name ? messages.validation.name : undefined}>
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
        <Field
          id="password"
          label={messages.form.password}
          error={errors.password ? messages.validation.password : undefined}
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby="password-error"
            {...register("password")}
          />
        </Field>
        {formError ? (
          <p role="alert" className="text-small text-danger">
            {formError}
          </p>
        ) : null}
        <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full">
          {isSubmitting ? messages.form.loading : messages.form.signupSubmit}
        </Button>
      </form>
      {googleEnabled ? (
        <Button asChild variant="secondary" className="min-h-12 w-full">
          <a href="/api/v1/auth/google" lang="en">
            {messages.form.google}
          </a>
        </Button>
      ) : null}
    </>
  );
}
