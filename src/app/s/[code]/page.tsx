import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readDB } from "@/lib/db";
import { storefrontFor } from "@/lib/stats";
import { StoreClient } from "./ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const store = storefrontFor(await readDB(), code);
  return { title: store ? store.name : "店舗" };
}

export default async function StorePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const store = storefrontFor(await readDB(), code);
  if (!store) notFound();
  return <StoreClient store={store} />;
}
