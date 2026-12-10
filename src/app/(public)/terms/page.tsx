import { StaticPage, StaticSections, buildStaticMetadata } from "@/components/public/static-page";
import { messages } from "@/lib/messages";

const UPDATED_AT = new Date("2026-12-10T00:00:00.000Z");

export const metadata = buildStaticMetadata({
  path: "/terms",
  title: messages.staticPages.terms.title,
  description: messages.staticPages.terms.metaDescription,
});

export default function TermsPage() {
  return (
    <StaticPage
      title={messages.staticPages.terms.title}
      intro={messages.staticPages.terms.intro}
      updatedAt={UPDATED_AT}
    >
      <StaticSections sections={messages.staticPages.terms.sections} />
    </StaticPage>
  );
}
