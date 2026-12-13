import { NotFoundPanel } from "@/components/public/not-found-panel";
import { messages } from "@/lib/messages";

export default function DepartmentNotFound() {
  return (
    <NotFoundPanel
      title={messages.departmentPage.notFoundTitle}
      body={messages.departmentPage.notFoundBody}
    />
  );
}
