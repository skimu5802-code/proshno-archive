import { TakedownForm } from "@/components/public/takedown-form";
import { StaticPage, buildStaticMetadata } from "@/components/public/static-page";
import { messages } from "@/lib/messages";

const UPDATED_AT = new Date("2026-12-14T00:00:00.000Z");

export const metadata = buildStaticMetadata({
  path: "/takedown",
  title: messages.staticPages.takedown.title,
  description: messages.staticPages.takedown.metaDescription,
});

export default function TakedownPage() {
  return (
    <StaticPage
      title={messages.staticPages.takedown.title}
      intro={messages.staticPages.takedown.intro}
      updatedAt={UPDATED_AT}
    >
      <TakedownForm />
    </StaticPage>
  );
}
