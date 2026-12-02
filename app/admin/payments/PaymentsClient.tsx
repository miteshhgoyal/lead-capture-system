"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CreditCard, Download, IndianRupee, Percent, RefreshCw, RotateCcw, Users } from "lucide-react";
import { RevenueRulesCard } from "./RevenueRulesCard";
import {
  Badge,
  Button,
  Card,
  DatePickerTrigger,
  Input,
  NativeSelect,
  SearchInput,
  StatTile,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { compactINR, formatINR } from "@/lib/format";
import type { PaymentRow, PaymentsSummary } from "@/lib/partner-payments";

interface ApiResponse {
  ok?: boolean;
  error?: string;
  available?: boolean;
  reason?: "not_configured" | "unreachable" | null;
  payments?: PaymentRow[];
  summary?: PaymentsSummary;
  partners?: { id: string; name: string; slug: string }[];
  pagination?: { total: number };
  products?: string[];
}

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";

export function PaymentsClient() {
  const router = useRouter();
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [summary, setSummary] = useState<PaymentsSummary | null>(null);
  const [partners, setPartners] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [partner, setPartner] = useState("");
  const [product, setProduct] = useState("");
  const [products, setProducts] = useState<string[]>([]);
  const [source, setSource] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sortField, setSortField] = useState("paidAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const filterQuery = useMemo(() => {
    const q = new URLSearchParams();
    if (debounced) q.set("q", debounced);
    if (partner) q.set("partner", partner);
    if (product) q.set("product", product);
    if (source) q.set("source", source);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    if (min) q.set("min", min);
    if (max) q.set("max", max);
    q.set("sortField", sortField);
    q.set("sortOrder", sortDir);
    return q;
  }, [debounced, partner, product, source, from, to, min, max, sortField, sortDir]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams(filterQuery);
      q.set("page", String(page));
      q.set("limit", String(limit));
      if (refreshKey > 0) q.set("fresh", "1");
      const res = await fetch(`/api/admin/payments?${q.toString()}`, { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = (await res.json()) as ApiResponse;
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to load payments");
      setUnavailable(
        data.available === false
          ? data.reason === "not_configured"
            ? "The Sales DB is not connected (set SALES_DB_URI)."
            : "The Sales DB could not be reached right now."
          : null
      );
      setRows(data.payments ?? []);
      setSummary(data.summary ?? null);
      setPartners(data.partners ?? []);
      setProducts(data.products ?? []);
      setTotal(data.pagination?.total ?? 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, [filterQuery, page, limit, refreshKey, router]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(search || partner || product || source || from || to || min || max);
  const clear = () => {
    setSearch("");
    setDebounced("");
    setPartner("");
    setProduct("");
    setSource("");
    setFrom("");
    setTo("");
    setMin("");
    setMax("");
    setPage(1);
  };
  const reset = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const onSort = (field: string) => {
    if (field === sortField) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortDir(field === "partnerName" || field === "leadName" ? "asc" : "desc");
    }
    setPage(1);
  };

  const columns: Column<PaymentRow>[] = [
    { key: "paidAt", header: "Paid on", sortable: true, render: (r) => <span className="whitespace-nowrap text-xs text-mute tabular-nums">{fmtDate(r.paidAt)}</span> },
    {
      key: "partnerName",
      header: "Partner",
      sortable: true,
      render: (r) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-medium text-ink">
            <span className="truncate">{r.partnerName}</span>
            {!r.partnerActive && <Badge variant="down">Inactive</Badge>}
          </div>
          <div className="flex gap-2 font-mono text-xs text-mute">
            <span>/{r.partnerSlug}</span>
            <Link href={`/admin/partners/${r.partnerId}/revenue`} className="font-sans font-medium text-primary-700 hover:underline">
              revenue →
            </Link>
          </div>
        </div>
      ),
    },
    {
      key: "leadName",
      header: "Lead",
      sortable: true,
      render: (r) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-medium text-ink">
            <span className="truncate">{r.leadName}</span>
            {r.shared && (
              <span title="This phone number is a lead of more than one partner; the payment is listed under each.">
                <Badge variant="mute">Shared</Badge>
              </span>
            )}
          </div>
          <div className="font-mono text-xs text-mute">{r.leadPhone}</div>
          <div className="truncate font-mono text-xs text-faint">{r.leadEmail}</div>
        </div>
      ),
    },
    { key: "product", header: "Product", render: (r) => <span className="text-xs font-medium text-ink-body">{r.product}</span> },
    { key: "amount", header: "Amount", sortable: true, align: "right", render: (r) => <span className="font-semibold tabular-nums text-up">{formatINR(r.amount)}</span> },
    {
      key: "share",
      header: "Partner share",
      sortable: true,
      align: "right",
      render: (r) =>
        r.sharePercent > 0 ? (
          <div className="tabular-nums">
            <div className="font-semibold text-ink">{formatINR(r.share)}</div>
            <div className="text-xs text-mute">{r.sharePercent}%</div>
          </div>
        ) : (
          <span className="text-faint">–</span>
        ),
    },
    {
      key: "txnId",
      header: "Transaction",
      render: (r) => (
        <div>
          <div className="max-w-[170px] truncate font-mono text-xs text-ink" title={r.txnId}>{r.txnId}</div>
          <div className="text-xs text-mute">{r.source === "payments" ? "Payments" : "Webhook"}{r.kind ? ` · ${r.kind}` : ""}</div>
        </div>
      ),
    },
    { key: "leadCreatedAt", header: "Lead signed up", render: (r) => <span className="whitespace-nowrap text-xs text-mute tabular-nums">{fmtDate(r.leadCreatedAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <RevenueRulesCard onSaved={() => setRefreshKey((k) => k + 1)} />

      {unavailable && (
        <div className="flex items-start gap-3 rounded-2xl border border-warn-border bg-warn-bg p-4 text-sm text-warn">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{unavailable}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Revenue (filtered)"
          value={summary ? compactINR(summary.revenue) : "–"}
          subtext={summary ? formatINR(summary.revenue) : undefined}
          icon={<IndianRupee className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Partner share"
          value={summary ? compactINR(summary.share) : "–"}
          subtext={summary ? formatINR(summary.share) : undefined}
          icon={<Percent className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Payments"
          value={summary ? summary.payments.toLocaleString() : "–"}
          subtext={summary ? `${summary.payingCustomers.toLocaleString()} paying customers` : undefined}
          icon={<CreditCard className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Partners"
          value={summary ? summary.partners.toLocaleString() : "–"}
          subtext="with payments in this view"
          icon={<Users className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
      </div>

      <Card className="space-y-4 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-mute">Search</label>
            <SearchInput
              placeholder="Lead name, phone, email, transaction id or partner…"
              value={search}
              onClear={() => setSearch("")}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-mute">Partner</label>
            <NativeSelect aria-label="Partner filter" value={partner} onChange={(e) => reset(setPartner)(e.target.value)}>
              <option value="">All partners</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (/{p.slug})
                </option>
              ))}
            </NativeSelect>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-mute">Product</label>
            <NativeSelect aria-label="Product filter" value={product} onChange={(e) => reset(setProduct)(e.target.value)}>
              <option value="">All products</option>
              {products.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-mute">Source</label>
            <NativeSelect aria-label="Source filter" value={source} onChange={(e) => reset(setSource)(e.target.value)}>
              <option value="">Payments + webhook</option>
              <option value="payments">Payments only</option>
              <option value="webhook">Webhook only</option>
            </NativeSelect>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-mute">Paid:</span>
            <DatePickerTrigger label="Paid from" value={from} onChange={(e) => reset(setFrom)(e.target.value)} />
            <span className="text-xs text-mute">to</span>
            <DatePickerTrigger label="Paid to" value={to} onChange={(e) => reset(setTo)(e.target.value)} />
            <span className="ml-2 text-xs font-medium text-mute">Amount ₹</span>
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="min"
              value={min}
              onChange={(e) => reset(setMin)(e.target.value)}
              className="w-24 text-xs"
              aria-label="Minimum amount"
            />
            <span className="text-xs text-mute">–</span>
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="max"
              value={max}
              onChange={(e) => reset(setMax)(e.target.value)}
              className="w-24 text-xs"
              aria-label="Maximum amount"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clear}
                icon={<RotateCcw className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                className="text-down hover:bg-down-bg hover:text-down"
              >
                Clear filters
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRefreshKey((k) => k + 1)}
              disabled={loading}
              icon={<RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} aria-hidden="true" />}
            >
              Refresh
            </Button>
            <a href={`/api/admin/payments/export?${filterQuery.toString()}`} download>
              <Button variant="soft" size="sm" icon={<Download className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}>
                Export Data
              </Button>
            </a>
          </div>
        </div>
      </Card>

      <DataTable<PaymentRow>
        columns={columns}
        data={rows}
        total={total}
        page={page}
        pageSize={limit}
        loading={loading}
        error={error}
        onRetry={() => void load()}
        sortField={sortField}
        sortDir={sortDir}
        getRowId={(r) => r.id}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setLimit(n);
          setPage(1);
        }}
        onSortChange={onSort}
        emptyMessage={hasFilters ? "No payments match these filters." : "No payments from partner leads yet."}
      />
    </div>
  );
}
