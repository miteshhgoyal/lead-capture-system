"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Badge, Card, type BadgeVariant } from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/format";
import type { AdminTree, TreeNode, TreeTotals } from "@/lib/admin-tree";

const KIND: Record<TreeNode["kind"], { label: string; variant: BadgeVariant }> = {
  subadmin: { label: "Sub-admin", variant: "info" },
  admin: { label: "Admin", variant: "accent" },
  "self-signup": { label: "Open sign-up", variant: "up" },
  deleted: { label: "Removed", variant: "down" },
};

const num = (n: number) => n.toLocaleString("en-IN");

export function TreeTotalsRow({ totals, revenueAvailable }: { totals: TreeTotals; revenueAvailable: boolean }) {
  const items: [string, string][] = [
    ["Partners", `${num(totals.partners)} (${num(totals.activePartners)} active)`],
    ["Leads", num(totals.leads)],
    ["Leads · 30 days", num(totals.leads30d)],
    ["Revenue", revenueAvailable ? formatINR(totals.revenue) : "—"],
    ["Partner share", revenueAvailable ? formatINR(totals.partnerShare) : "—"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map(([label, value]) => (
        <Card key={label} className="!p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-warm-gray">{label}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-ink-black">{value}</p>
        </Card>
      ))}
    </div>
  );
}

/**
 * Creator -> partners -> leads / revenue. Each row expands to the partners that creator brought in.
 * `actions` renders per-row controls (edit / delete) on the Users page.
 */
export function TeamTree({
  tree,
  actions,
  defaultOpen = false,
}: {
  tree: AdminTree;
  actions?: (node: TreeNode) => ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const rev = (n: number) => (tree.revenueAvailable ? formatINR(n) : "—");

  if (tree.nodes.length === 0) {
    return <Card className="text-center text-sm text-warm-gray">No partners yet.</Card>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-stone-border bg-pure-white portal-card">
      <div className="hidden grid-cols-[minmax(0,2.2fr)_repeat(4,minmax(0,1fr))_auto] gap-3 border-b border-stone-border bg-stone-canvas px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.06em] text-warm-gray md:grid">
        <span>Created by</span>
        <span className="text-right">Partners</span>
        <span className="text-right">Leads</span>
        <span className="text-right">Revenue</span>
        <span className="text-right">Partner share</span>
        <span className="w-16" />
      </div>
      {tree.nodes.map((node) => {
        const isOpen = open[node.key] ?? defaultOpen;
        const kind = KIND[node.kind];
        return (
          <div key={node.key} className="border-b border-stone-border last:border-b-0">
            <div className="grid grid-cols-2 items-center gap-3 px-4 py-3 md:grid-cols-[minmax(0,2.2fr)_repeat(4,minmax(0,1fr))_auto]">
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [node.key]: !isOpen }))}
                aria-expanded={isOpen}
                className="col-span-2 flex min-w-0 items-center gap-2 text-left md:col-span-1"
              >
                <ChevronRight className={`size-4 shrink-0 text-warm-gray transition-transform ${isOpen ? "rotate-90" : ""}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium text-ink-black">{node.name}</span>
                    <Badge variant={kind.variant}>{kind.label}</Badge>
                    {node.isActive === false && <Badge variant="down">Inactive</Badge>}
                  </span>
                  {node.email && <span className="block truncate text-xs text-warm-gray">{node.email}</span>}
                </span>
              </button>
              <Stat label="Partners" value={`${num(node.totals.partners)}`} sub={`${num(node.totals.activePartners)} active`} />
              <Stat label="Leads" value={num(node.totals.leads)} sub={`${num(node.totals.leads30d)} in 30d`} />
              <Stat label="Revenue" value={rev(node.totals.revenue)} sub={`${num(node.totals.payingCustomers)} paying`} />
              <Stat label="Partner share" value={rev(node.totals.partnerShare)} />
              <div className="col-span-2 flex justify-end gap-1 md:col-span-1 md:w-16">{actions?.(node)}</div>
            </div>

            {isOpen && (
              <div className="bg-stone-canvas/60 px-4 pb-3 pt-1">
                {node.partners.length === 0 ? (
                  <p className="py-2 pl-6 text-xs text-warm-gray">No partners created yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-xs">
                      <thead>
                        <tr className="text-left text-[10px] uppercase tracking-[0.06em] text-warm-gray">
                          <th className="py-2 pl-6 font-medium">Partner</th>
                          <th className="py-2 font-medium">Created</th>
                          <th className="py-2 text-right font-medium">Leads</th>
                          <th className="py-2 text-right font-medium">Revenue</th>
                          <th className="py-2 text-right font-medium">Share</th>
                          <th className="py-2" />
                        </tr>
                      </thead>
                      <tbody>
                        {node.partners.map((p) => (
                          <tr key={p.id} className="border-t border-stone-border/70">
                            <td className="py-2 pl-6">
                              <span className="font-medium text-ink-black">{p.name}</span>{" "}
                              <span className="font-mono text-warm-gray">/{p.slug}</span>
                              {!p.isActive && <span className="ml-1.5 text-down">· inactive</span>}
                            </td>
                            <td className="py-2 text-warm-gray">{new Date(p.createdAt).toLocaleDateString("en-IN")}</td>
                            <td className="py-2 text-right tabular-nums">{num(p.leads)}</td>
                            <td className="py-2 text-right tabular-nums">{rev(p.revenue)}</td>
                            <td className="py-2 text-right tabular-nums">
                              {rev(p.share)} <span className="text-warm-gray">({p.sharePercent}%)</span>
                            </td>
                            <td className="py-2 text-right">
                              <Link href={`/admin/partners/${p.id}/revenue`} className="inline-flex items-center gap-1 text-blue-edge hover:underline">
                                Revenue <ExternalLink className="size-3" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="text-left md:text-right">
      <span className="block text-[10px] uppercase tracking-[0.06em] text-warm-gray md:hidden">{label}</span>
      <span className="block text-sm font-medium tabular-nums text-ink-black">{value}</span>
      {sub && <span className="block text-[11px] text-warm-gray">{sub}</span>}
    </div>
  );
}
