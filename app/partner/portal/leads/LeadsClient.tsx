"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import {
  Badge,
  Button,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { UnifiedFilterBar, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { formatINR } from "@/lib/format";
import { EXPERIENCE_OPTIONS, INDIAN_STATES, OUTSIDE_INDIA } from "@/lib/validation/lead-client";

interface Row {
  id: string;
  name: string;
  phone: string;
  email: string;
  country: string;
  state: string;
  experience: string;
  status: string;
  revenue: number;
  createdAt: string;
}

const STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
  new: { label: "New", variant: "accent" },
  contacted: { label: "Contacted", variant: "warn" },
  joined: { label: "Joined", variant: "up" },
  "not-interested": { label: "Not interested", variant: "down" },
};

export function LeadsClient() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revenueAvailable, setRevenueAvailable] = useState(true);
  const [stateOptions, setStateOptions] = useState<string[]>(() => [...INDIAN_STATES, OUTSIDE_INDIA]);

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("all");
  const [paid, setPaid] = useState("all");
  const [stateF, setStateF] = useState("all");
  const [experience, setExperience] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortField, setSortField] = useState("createdAt");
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
    if (status !== "all") q.set("status", status);
    if (paid !== "all") q.set("paid", paid);
    if (stateF !== "all") q.set("state", stateF);
    if (experience !== "all") q.set("experience", experience);
    if (startDate) q.set("startDate", startDate);
    if (endDate) q.set("endDate", endDate);
    q.set("sortField", sortField);
    q.set("sortOrder", sortDir);
    return q;
  }, [debounced, status, paid, stateF, experience, startDate, endDate, sortField, sortDir]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams(filterQuery);
      q.set("page", String(page));
      q.set("limit", String(limit));
      const res = await fetch(`/api/partner/leads?${q.toString()}`);
      if (res.status === 401) {
        router.push("/partner/login");
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        leads?: Row[];
        availableStates?: string[];
        pagination?: { total: number };
        revenueAvailable?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to load leads");
      setRows(data.leads ?? []);
      if (Array.isArray(data.availableStates) && data.availableStates.length > 0) {
        setStateOptions(data.availableStates);
      }
      setTotal(data.pagination?.total ?? 0);
      setRevenueAvailable(data.revenueAvailable !== false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load leads");
    } finally {
      setLoading(false);
    }
  }, [filterQuery, page, limit, router]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(search || status !== "all" || paid !== "all" || stateF !== "all" || experience !== "all" || startDate || endDate);
  const clear = () => {
    setSearch("");
    setDebounced("");
    setStatus("all");
    setPaid("all");
    setStateF("all");
    setExperience("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const onSort = (field: string) => {
    if (field === sortField) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const columns: Column<Row>[] = [
    { key: "name", header: "Name", sortable: true, render: (r) => <span className="font-medium text-ink">{r.name}</span> },
    { key: "phone", header: "Phone", render: (r) => <span className="font-mono text-xs text-mute">{r.phone}</span> },
    { key: "email", header: "Email", render: (r) => <span className="font-mono text-xs text-mute">{r.email}</span> },
    { key: "country", header: "Country", sortable: true },
    { key: "state", header: "State", sortable: true, render: (r) => <span className="whitespace-nowrap text-xs text-ink">{r.state || "–"}</span> },
    { key: "experience", header: "Experience", sortable: true, render: (r) => <span className="whitespace-nowrap text-xs text-mute">{r.experience || "–"}</span> },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (r) => (
        <Badge variant={STATUS[r.status]?.variant ?? "mute"} dot>
          {STATUS[r.status]?.label ?? r.status}
        </Badge>
      ),
    },
    ...(revenueAvailable
      ? [
          {
            key: "revenue",
            header: "Revenue",
            align: "right" as const,
            render: (r: Row) =>
              r.revenue > 0 ? (
                <span className="font-semibold tabular-nums text-up">{formatINR(r.revenue)}</span>
              ) : (
                <span className="text-faint">–</span>
              ),
          },
        ]
      : []),
    {
      key: "createdAt",
      header: "Date",
      sortable: true,
      render: (r) => (
        <span className="whitespace-nowrap text-xs text-mute tabular-nums">
          {new Date(r.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
        </span>
      ),
    },
  ];

  const leadFilters: UnifiedFilterDef[] = [
    {
      kind: "select",
      key: "status",
      label: "Status",
      emptyValue: "all",
      emptyLabel: "All statuses",
      value: status,
      onChange: (v) => {
        setStatus(v);
        setPage(1);
      },
      options: Object.entries(STATUS).map(([v, s]) => ({ value: v, label: s.label })),
    },
    {
      kind: "select",
      key: "state",
      label: "State",
      emptyValue: "all",
      emptyLabel: "All states",
      searchable: false,
      value: stateF,
      onChange: (v) => {
        setStateF(v);
        setPage(1);
      },
      options: stateOptions.map((s) => ({ value: s, label: s })),
    },
    {
      kind: "select",
      key: "experience",
      label: "Experience",
      emptyValue: "all",
      emptyLabel: "All levels",
      value: experience,
      onChange: (v) => {
        setExperience(v);
        setPage(1);
      },
      options: EXPERIENCE_OPTIONS.map((e) => ({ value: e, label: e })),
    },
    {
      kind: "select",
      key: "paid",
      label: "Payment",
      emptyValue: "all",
      emptyLabel: "All leads",
      value: paid,
      onChange: (v) => {
        setPaid(v);
        setPage(1);
      },
      disabled: !revenueAvailable,
      disabledHint: "Revenue tracking is not active yet",
      options: [
        { value: "yes", label: "Paid" },
        { value: "no", label: "Not paid" },
      ],
    },
    {
      kind: "daterange",
      key: "created",
      label: "Captured",
      from: startDate,
      to: endDate,
      onChange: (f, t) => {
        setStartDate(f);
        setEndDate(t);
        setPage(1);
      },
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable<Row>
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
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name…"
        tools={
          <a href={`/api/partner/leads/export?${filterQuery.toString()}`} download>
            <Button variant="soft" size="sm" icon={<Download className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}>
              Export Data
            </Button>
          </a>
        }
        toolbar={<UnifiedFilterBar filters={leadFilters} onClearAll={clear} />}
        emptyMessage={hasFilters ? "No leads match these filters." : "No leads yet. Share your link to get started."}
      />
    </div>
  );
}
