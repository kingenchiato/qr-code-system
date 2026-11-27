import type { Metadata } from "next";
import { AdminClient } from "./ui";

export const metadata: Metadata = { title: "運営" };

export default function AdminPage() {
  return <AdminClient />;
}
