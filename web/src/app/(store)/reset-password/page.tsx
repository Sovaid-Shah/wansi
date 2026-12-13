import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/AccountRecovery";

export const metadata: Metadata = { title: "Choose a New Password", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Page({ searchParams }: Props) {
  const sp = await searchParams;
  return <ResetPasswordForm uid={one(sp.uid)} token={one(sp.token)} />;
}
