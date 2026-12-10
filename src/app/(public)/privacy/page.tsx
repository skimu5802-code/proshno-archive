import { StaticPage, StaticSections, buildStaticMetadata } from "@/components/public/static-page";
import { messages } from "@/lib/messages";

const UPDATED_AT = new Date("2026-12-10T00:00:00.000Z");

export const metadata = buildStaticMetadata({
  path: "/privacy",
  title: messages.staticPages.privacy.title,
  description: messages.staticPages.privacy.metaDescription,
});

export default function PrivacyPage() {
  return (
    <StaticPage
      title={messages.staticPages.privacy.title}
      intro={messages.staticPages.privacy.intro}
      updatedAt={UPDATED_AT}
    >
      <StaticSections sections={messages.staticPages.privacy.sections} />
    </StaticPage>
  );
}
