import type { Metadata } from "next";
import AccountPageContent from "@/components/account/account-content";
import { markRequestTime } from "@/lib/request-time";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AccountPage() {
  markRequestTime();
  return <AccountPageContent />;
}
