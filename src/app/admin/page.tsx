import AdminPageContent from "@/components/admin/admin-content";
import { markRequestTime } from "@/lib/request-time";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminPage() {
  markRequestTime();
  return <AdminPageContent />;
}
