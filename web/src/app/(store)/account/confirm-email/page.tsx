import type { Metadata } from "next";
import { ConfirmEmailChange } from "@/components/AccountRecovery";

export const metadata: Metadata = { title: "Confirm Email Change", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const { token } = await searchParams;
  return <ConfirmEmailChange token={Array.isArray(token) ? token[0] : token} />;
}
