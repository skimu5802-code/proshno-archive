import { NotFoundPanel } from "@/components/public/not-found-panel";
import { messages } from "@/lib/messages";

export default function ProgramYearNotFound() {
  return (
    <NotFoundPanel
      title={messages.programYearPage.notFoundTitle}
      body={messages.programYearPage.notFoundBody}
    />
  );
}
