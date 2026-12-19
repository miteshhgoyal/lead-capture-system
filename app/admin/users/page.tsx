import type { Metadata } from "next";
import { UsersClient } from "./UsersClient";

export const metadata: Metadata = { title: "Sub-admins" };

export default function UsersPage() {
  return <UsersClient />;
}
