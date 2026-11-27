import type { Metadata } from "next";
import { PartnerClient } from "./ui";

export const metadata: Metadata = { title: "取引先" };

export default function PartnerPage() {
  return <PartnerClient />;
}
