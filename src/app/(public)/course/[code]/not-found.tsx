import { NotFoundPanel } from "@/components/public/not-found-panel";
import { messages } from "@/lib/messages";

export default function CourseNotFound() {
  return (
    <NotFoundPanel
      title={messages.coursePage.notFoundTitle}
      body={messages.coursePage.notFoundBody}
    />
  );
}
