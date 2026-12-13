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
import { contactSchema, type ContactValues } from "@/lib/validators/contact";

export function ContactForm({ defaultQuestionLink }: { defaultQuestionLink?: string }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      message: "",
      questionLink: defaultQuestionLink ?? "",
    },
  });

  const onSubmit = async (values: ContactValues): Promise<void> => {
    setFormError(null);
    const result = await postJson<{ message: string }>("/api/v1/contact", values);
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
          <AlertTitle>{messages.contact.successTitle}</AlertTitle>
          <AlertDescription>{messages.contact.successBody}</AlertDescription>
        </Alert>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            reset({ name: "", email: "", message: "", questionLink: defaultQuestionLink ?? "" });
            setDone(false);
          }}
        >
          {messages.contact.sendAnother}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <Field
        id="contact-name"
        label={messages.contact.nameLabel}
        error={errors.name ? messages.contact.nameRequired : undefined}
      >
        <Input
          id="contact-name"
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby="contact-name-error"
          {...register("name")}
        />
      </Field>
      <Field
        id="contact-email"
        label={messages.contact.emailLabel}
        error={errors.email ? messages.contact.emailInvalid : undefined}
      >
        <Input
          id="contact-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby="contact-email-error"
          {...register("email")}
        />
      </Field>
      <Field
        id="contact-message"
        label={messages.contact.messageLabel}
        error={
          errors.message
            ? errors.message.type === "too_big"
              ? messages.contact.messageTooLong
              : messages.contact.messageRequired
            : undefined
        }
      >
        <Textarea
          id="contact-message"
          rows={6}
          aria-invalid={Boolean(errors.message)}
          aria-describedby="contact-message-error"
          {...register("message")}
        />
      </Field>
      <div className="flex flex-col">
        <Field
          id="contact-question-link"
          label={messages.contact.questionLinkLabel}
          error={errors.questionLink ? messages.contact.questionLinkInvalid : undefined}
        >
          <Input
            id="contact-question-link"
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="/question/eco-101-2024"
            aria-invalid={Boolean(errors.questionLink)}
            aria-describedby="contact-question-link-error contact-question-link-hint"
            {...register("questionLink")}
          />
        </Field>
        <p id="contact-question-link-hint" className="mt-1 text-small text-text-muted">
          {messages.contact.questionLinkHint}
        </p>
      </div>
      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{formError}</AlertTitle>
        </Alert>
      ) : null}
      <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full sm:w-auto">
        {isSubmitting ? messages.contact.sending : messages.contact.submit}
      </Button>
    </form>
  );
}
