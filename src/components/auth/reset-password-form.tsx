"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { resetPasswordSchema, type ResetValues } from "@/lib/validators/auth";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: token ?? "", password: "" },
  });

  const onSubmit = async (values: ResetValues): Promise<void> => {
    setResultMessage(null);
    if (!token) {
      setResultMessage(messages.errors.invalidToken);
      return;
    }
    const result = await postJson<{ message: string }>("/api/v1/auth/password-reset/confirm", {
      token,
      password: values.password,
    });
    setResultMessage(result.data?.message ?? result.error?.message ?? messages.errors.internal);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Field
        id="new-password"
        label={messages.form.newPassword}
        error={errors.password ? messages.validation.password : undefined}
      >
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby="new-password-error"
          {...register("password")}
        />
      </Field>
      {!token ? (
        <p role="alert" className="text-small text-danger">
          {messages.validation.token}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full">
        {isSubmitting ? messages.form.loading : messages.form.resetSubmit}
      </Button>
      {resultMessage ? (
        <p role="status" className="text-small text-text-muted">
          {resultMessage}
        </p>
      ) : null}
    </form>
  );
}
