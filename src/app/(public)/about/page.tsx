import { StaticPage, StaticSections, buildStaticMetadata } from "@/components/public/static-page";
import { messages } from "@/lib/messages";

const UPDATED_AT = new Date("2026-12-10T00:00:00.000Z");

export const metadata = buildStaticMetadata({
  path: "/about",
  title: messages.staticPages.about.title,
  description: messages.staticPages.about.metaDescription,
});

export default function AboutPage() {
  return (
    <StaticPage
      title={messages.staticPages.about.title}
      intro={messages.staticPages.about.intro}
      updatedAt={UPDATED_AT}
    >
      <StaticSections sections={messages.staticPages.about.sections} />
    </StaticPage>
  );
}
