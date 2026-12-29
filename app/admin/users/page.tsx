import type { Metadata } from "next";
import { UsersClient } from "./UsersClient";

export const metadata: Metadata = { title: "Team" };

export default function UsersPage() {
  return <UsersClient />;
}
