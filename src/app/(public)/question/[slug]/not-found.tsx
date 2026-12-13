import { NotFoundPanel } from "@/components/public/not-found-panel";
import { messages } from "@/lib/messages";

export default function QuestionNotFound() {
  return (
    <NotFoundPanel
      title={messages.questionPage.notFoundTitle}
      body={messages.questionPage.notFoundBody}
    />
  );
}
