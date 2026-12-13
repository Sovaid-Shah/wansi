import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/AccountRecovery";

export const metadata: Metadata = { title: "Forgot Password", robots: { index: false, follow: false } };

export default function Page() {
  return <ForgotPasswordForm />;
}
