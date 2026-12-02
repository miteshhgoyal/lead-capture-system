import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button, Card } from "@/components/admin/AdminPrimitives";
import { connectErrorMessage } from "@/autodm/accounts";

export default async function ConnectErrorPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return (
    <Card className="mx-auto mt-10 max-w-md space-y-4 p-8 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-down-bg text-down">
        <AlertTriangle className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h1 className="text-xl font-semibold text-ink">We couldn&apos;t connect your account</h1>
      <p className="text-sm text-mute">{connectErrorMessage(String(code ?? "failed").slice(0, 30))}</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link href="/api/autodm/connect/instagram" prefetch={false}>
          <Button size="sm">Try again</Button>
        </Link>
        <Link href="/autodm">
          <Button size="sm" variant="secondary">Back to AutoDM</Button>
        </Link>
      </div>
    </Card>
  );
}
