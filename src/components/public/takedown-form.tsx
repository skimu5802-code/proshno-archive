"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { CheckCircle2 } from "lucide-react";
import { Field } from "@/components/auth/field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";
import { takedownCreateSchema, type TakedownValues } from "@/lib/validators/takedown";

export function TakedownForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TakedownValues>({
    resolver: zodResolver(takedownCreateSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { name: "", email: "", reason: "", questionLink: "" },
  });

  const onSubmit = async (values: TakedownValues): Promise<void> => {
    setFormError(null);
    const result = await postJson<{ message: string }>("/api/v1/takedown", values);
    if (!result.ok) {
      setFormError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Alert>
          <CheckCircle2 aria-hidden="true" className="text-success" />
          <AlertTitle>{messages.takedown.successTitle}</AlertTitle>
          <AlertDescription>{messages.takedown.successBody}</AlertDescription>
        </Alert>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            reset({ name: "", email: "", reason: "", questionLink: "" });
            setDone(false);
          }}
        >
          {messages.takedown.sendAnother}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <Field
        id="takedown-name"
        label={messages.takedown.nameLabel}
        error={errors.name ? messages.takedown.nameRequired : undefined}
      >
        <Input
          id="takedown-name"
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
      </Field>

      <Field
        id="takedown-email"
        label={messages.takedown.emailLabel}
        error={errors.email ? messages.takedown.emailInvalid : undefined}
      >
        <Input
          id="takedown-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </Field>

      <Field
        id="takedown-reason"
        label={messages.takedown.reasonLabel}
        error={
          errors.reason
            ? errors.reason.type === "too_big"
              ? messages.takedown.reasonTooLong
              : messages.takedown.reasonRequired
            : undefined
        }
      >
        <Textarea
          id="takedown-reason"
          rows={6}
          aria-invalid={Boolean(errors.reason)}
          {...register("reason")}
        />
      </Field>

      <div className="flex flex-col">
        <Field
          id="takedown-question-link"
          label={messages.takedown.questionLinkLabel}
          error={errors.questionLink ? messages.takedown.questionLinkInvalid : undefined}
        >
          <Input
            id="takedown-question-link"
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="/question/eco-101-2024"
            aria-invalid={Boolean(errors.questionLink)}
            aria-describedby="takedown-question-link-hint"
            {...register("questionLink")}
          />
        </Field>
        <p id="takedown-question-link-hint" className="mt-1 text-small text-text-muted">
          {messages.takedown.questionLinkHint}
        </p>
      </div>

      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{formError}</AlertTitle>
        </Alert>
      ) : null}

      <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full sm:w-auto">
        {isSubmitting ? messages.takedown.sending : messages.takedown.submit}
      </Button>
    </form>
  );
}
