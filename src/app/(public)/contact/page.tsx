import { Suspense } from "react";
import { ContactForm } from "@/components/public/contact-form";
import { StaticPage, buildStaticMetadata } from "@/components/public/static-page";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";

const UPDATED_AT = new Date("2026-12-10T00:00:00.000Z");

export const metadata = buildStaticMetadata({
  path: "/contact",
  title: messages.staticPages.contact.title,
  description: messages.staticPages.contact.metaDescription,
});

type ContactSearchParams = Promise<{ question?: string | string[] }>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export default function ContactPage({
  searchParams,
}: {
  searchParams: ContactSearchParams;
}) {
  return (
    <StaticPage
      title={messages.staticPages.contact.title}
      intro={messages.staticPages.contact.intro}
      updatedAt={UPDATED_AT}
    >
      <Suspense fallback={<ContactForm />}>
        <ContactFormContent searchParams={searchParams} />
      </Suspense>
    </StaticPage>
  );
}

async function ContactFormContent({
  searchParams,
}: {
  searchParams: ContactSearchParams;
}) {
  markRequestTime();
  const params = await searchParams;
  const question = firstParam(params.question);
  const defaultQuestionLink = question ? `/question/${question}` : undefined;

  return <ContactForm defaultQuestionLink={defaultQuestionLink} />;
}
