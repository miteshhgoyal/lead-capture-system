import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button, Card } from "@/components/admin/AdminPrimitives";

export default function ConnectedPage() {
  return (
    <Card className="mx-auto mt-10 max-w-md space-y-4 p-8 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-up-bg text-up">
        <CheckCircle2 className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h1 className="text-xl font-semibold text-ink">Account connected</h1>
      <p className="text-sm text-mute">Your account is connected. Create your first automation to start replying automatically.</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link href="/autodm/automations/new">
          <Button size="sm">Create automation</Button>
        </Link>
        <Link href="/autodm">
          <Button size="sm" variant="secondary">Back to AutoDM</Button>
        </Link>
      </div>
    </Card>
  );
}
