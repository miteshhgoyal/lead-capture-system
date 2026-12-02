"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ArrowRight,
  Download,
  Eye,
  MessageCircle,
  RotateCcw,
  Trash2,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  DatePickerTrigger,
  EmptyState,
  ErrorState,
  NativeSelect,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
  Textarea,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { Drawer } from "@/components/admin/Drawer";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { CAPITAL_OPTIONS, type LeadStatus } from "@/lib/validation/lead";

interface LeadItem {
  _id: string;
  name: string;
  phone: string;
  countryCode: string;
  email: string;
  age: number;
  profession: string;
  capital: string;
  country: string;
  partnerSlug: string;
  partnerName: string;
  source: "partner-page" | "direct" | "webhook";
  webhookTag?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer?: string;
  landingUrl?: string;
  ip?: string;
  userAgent?: string;
  device?: string;
  status: LeadStatus;
  notes?: string;
  isDuplicate: boolean;
  duplicateCount: number;
  createdAt: string;
  updatedAt: string;
}

function statusSelectClass(status: LeadStatus) {
  return status === "new"
    ? "border-primary-200 bg-primary-50 text-primary-700"
    : status === "contacted"
    ? "border-warn-border bg-warn-bg text-warn"
    : status === "joined"
    ? "border-up-border bg-up-bg text-up"
    : "border-down-border bg-down-bg text-down";
}

function statusBadgeVariant(status: LeadStatus): BadgeVariant {
  if (status === "new") return "accent";
  if (status === "contacted") return "warn";
  if (status === "joined") return "up";
  return "down";
}

export default function LeadsPage() {
  const { showToast } = useToast();

  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [totalLeads, setTotalLeads] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [partnerFilter, setPartnerFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [capitalFilter, setCapitalFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [partnersList, setPartnersList] = useState<{ slug: string; name: string }[]>([]);

  // Selection & Bulk
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<LeadStatus>("contacted");

  // Lead Detail Drawer
  const [activeLead, setActiveLead] = useState<LeadItem | null>(null);
  const [editNotes, setEditNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  // Delete Target
  const [deleteTarget, setDeleteTarget] = useState<LeadItem | null>(null);

  // Pre-select the partner when arriving from the Performance/Partners page (?partnerSlug=...)
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("partnerSlug");
    if (slug) setPartnerFilter(slug);
  }, []);

  // Load partners list for filter dropdown
  useEffect(() => {
    fetch("/api/admin/partners")
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.partners)) {
          setPartnersList(data.partners.map((p: { slug: string; name: string }) => ({ slug: p.slug, name: p.name })));
        }
      })
      .catch(() => {});
  }, []);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });

      if (search.trim()) q.set("q", search.trim());
      if (partnerFilter !== "all") q.set("partnerSlug", partnerFilter);
      if (statusFilter !== "all") q.set("status", statusFilter);
      if (capitalFilter !== "all") q.set("capital", capitalFilter);
      if (startDate) q.set("startDate", startDate);
      if (endDate) q.set("endDate", endDate);

      const res = await fetch(`/api/admin/leads?${q.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to fetch leads");
      }
      setLeads(json.leads);
      setTotalLeads(json.pagination.total);
      setTotalPages(json.pagination.totalPages);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to fetch leads";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, partnerFilter, statusFilter, capitalFilter, startDate, endDate, showToast]);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  const handleStatusChange = async (leadId: string, newStatus: LeadStatus) => {
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? { ...l, status: newStatus } : l)));
        if (activeLead && activeLead._id === leadId) {
          setActiveLead((prev) => (prev ? { ...prev, status: newStatus } : null));
        }
        showToast(`Lead status updated to "${newStatus}"`, "success");
      }
    } catch {
      showToast("Failed to update status", "error");
    }
  };

  const handleSaveNotes = async () => {
    if (!activeLead) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/admin/leads/${activeLead._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: editNotes }),
      });
      if (res.ok) {
        setLeads((prev) => prev.map((l) => (l._id === activeLead._id ? { ...l, notes: editNotes } : l)));
        setActiveLead((prev) => (prev ? { ...prev, notes: editNotes } : null));
        showToast("Notes updated", "success");
      }
    } catch {
      showToast("Failed to update notes", "error");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/leads/${deleteTarget._id}`, { method: "DELETE" });
      if (res.ok) {
        setLeads((prev) => prev.filter((l) => l._id !== deleteTarget._id));
        setTotalLeads((prev) => prev - 1);
        showToast("Lead deleted", "success");
      }
    } catch {
      showToast("Failed to delete lead", "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleBulkStatusUpdate = async () => {
    if (selectedIds.size === 0) return;
    try {
      const res = await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: Array.from(selectedIds),
          status: bulkStatus,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast(`Updated ${data.modifiedCount} leads to "${bulkStatus}"`, "success");
        setSelectedIds(new Set());
        void fetchLeads();
      }
    } catch {
      showToast("Bulk update failed", "error");
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedIds.size} selected leads?`)) return;

    try {
      const res = await fetch("/api/admin/leads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast(`Deleted ${data.deletedCount} leads`, "success");
        setSelectedIds(new Set());
        void fetchLeads();
      }
    } catch {
      showToast("Bulk delete failed", "error");
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === leads.length && leads.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(leads.map((l) => l._id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getExportUrl = () => {
    const q = new URLSearchParams();
    if (search.trim()) q.set("q", search.trim());
    if (partnerFilter !== "all") q.set("partnerSlug", partnerFilter);
    if (statusFilter !== "all") q.set("status", statusFilter);
    if (capitalFilter !== "all") q.set("capital", capitalFilter);
    if (startDate) q.set("startDate", startDate);
    if (endDate) q.set("endDate", endDate);
    return `/api/admin/leads/export?${q.toString()}`;
  };

  const openDetailDrawer = (lead: LeadItem) => {
    setActiveLead(lead);
    setEditNotes(lead.notes || "");
  };

  const allSelected = leads.length > 0 && selectedIds.size === leads.length;
  const hasFilters = Boolean(search || partnerFilter !== "all" || statusFilter !== "all" || capitalFilter !== "all" || startDate || endDate);

  const resetFilters = () => {
    setSearch("");
    setPartnerFilter("all");
    setStatusFilter("all");
    setCapitalFilter("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads"
        description={`${totalLeads.toLocaleString()} total captured webinar registrations across all sources.`}
      >
        <a href={getExportUrl()} download>
          <Button variant="soft" size="md" icon={<Download className="size-4" strokeWidth={1.5} aria-hidden="true" />}>
            Export Data
          </Button>
        </a>
      </PageHeader>

      {/* Filters Bar */}
      <Card className="space-y-4 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-mute">Search</label>
            <SearchInput
              placeholder="Search by name, phone, email…"
              value={search}
              onClear={() => {
                setSearch("");
                setPage(1);
              }}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-mute">Partner</label>
            <NativeSelect
              aria-label="Partner filter"
              value={partnerFilter}
              onChange={(e) => {
                setPartnerFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Partners</option>
              <option value="direct">Direct (No Partner)</option>
              {partnersList.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name} (/{p.slug})
                </option>
              ))}
            </NativeSelect>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-mute">Status</label>
            <NativeSelect
              aria-label="Status filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="joined">Joined</option>
              <option value="not-interested">Not Interested</option>
            </NativeSelect>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-mute">Capital</label>
            <NativeSelect
              aria-label="Capital filter"
              value={capitalFilter}
              onChange={(e) => {
                setCapitalFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Capital Ranges</option>
              {CAPITAL_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-mute">Date range:</span>
            <DatePickerTrigger
              label="Start date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
            <span className="text-xs text-mute">to</span>
            <DatePickerTrigger
              label="End date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              icon={<RotateCcw className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
              className="text-down hover:bg-down-bg hover:text-down"
            >
              Reset Filters
            </Button>
          )}
        </div>
      </Card>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-primary-200 bg-primary-50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-primary-800">
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white tabular-nums">
              {selectedIds.size}
            </span>
            <span>Selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              aria-label="Bulk status"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as LeadStatus)}
              className="h-9 text-xs"
            >
              <option value="new">Mark New</option>
              <option value="contacted">Mark Contacted</option>
              <option value="joined">Mark Joined</option>
              <option value="not-interested">Mark Not Interested</option>
            </NativeSelect>
            <Button size="sm" onClick={handleBulkStatusUpdate}>
              Apply Status
            </Button>
            <Button size="sm" variant="danger" onClick={handleBulkDelete}>
              Delete Selected
            </Button>
          </div>
        </div>
      )}

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)
        ) : error ? (
          <ErrorState message={error} onRetry={() => void fetchLeads()} />
        ) : leads.length === 0 ? (
          <EmptyState
            title="No leads found"
            description="No leads match your current filters."
            icon={<Users className="size-5" strokeWidth={1.5} aria-hidden="true" />}
            action={hasFilters ? <Button variant="secondary" size="sm" onClick={resetFilters}>Reset filters</Button> : undefined}
          />
        ) : (
          <>
            <label className="flex items-center gap-2 px-1 text-xs font-medium text-mute">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                className="size-4 rounded accent-primary-600"
              />
              Select all on this page
            </label>

            {leads.map((lead) => {
              const whatsappClean = lead.phone.replace(/[^\d]/g, "");
              const isSelected = selectedIds.has(lead._id);

              return (
                <div
                  key={lead._id}
                  className={`rounded-2xl border bg-card p-4 shadow-card ${
                    isSelected ? "border-primary-300 bg-primary-50/40" : "border-hairline"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectOne(lead._id)}
                      className="mt-1 size-4 shrink-0 rounded accent-primary-600"
                      aria-label={`Select ${lead.name}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="break-words font-semibold text-ink">{lead.name}</span>
                        {lead.isDuplicate && <Badge variant="warn">DUP</Badge>}
                      </div>
                      <div className="mt-0.5 text-xs text-mute tabular-nums">
                        {new Date(lead.createdAt).toLocaleDateString()}{" "}
                        {new Date(lead.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => openDetailDrawer(lead)}
                        className="inline-flex size-9 items-center justify-center rounded-lg text-mute hover:bg-bg-alt hover:text-ink"
                        aria-label="View lead details"
                      >
                        <Eye className="size-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(lead)}
                        className="inline-flex size-9 items-center justify-center rounded-lg text-mute hover:bg-down-bg hover:text-down"
                        aria-label="Delete lead"
                      >
                        <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 font-mono text-ink">
                      <span className="break-all">{lead.phone}</span>
                      <a
                        href={`https://wa.me/${whatsappClean}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 text-up"
                        aria-label="Chat on WhatsApp"
                      >
                        <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      </a>
                    </div>
                    <div className="break-all text-mute">{lead.email}</div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-mute">
                      <span>{lead.age} yrs · {lead.profession}</span>
                      <span className="font-medium text-ink">{lead.capital}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={lead.source === "partner-page" ? "accent" : "mute"}>{lead.partnerName}</Badge>
                      {lead.utm_source && <Badge variant="mute">{lead.utm_source}</Badge>}
                    </div>
                    <select
                      aria-label={`Status for ${lead.name}`}
                      value={lead.status}
                      onChange={(e) => handleStatusChange(lead._id, e.target.value as LeadStatus)}
                      className={`h-8 rounded-lg border px-2.5 text-xs font-semibold outline-none ${statusSelectClass(lead.status)}`}
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="joined">Joined</option>
                      <option value="not-interested">Not Interested</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </>
        )}

        <div className="rounded-2xl border border-hairline bg-card p-4 shadow-card">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={totalLeads}
            pageSize={limit}
            onPageChange={setPage}
            itemLabel="leads"
          />
        </div>
      </div>

      {/* Desktop Table */}
      <Card className="hidden overflow-hidden p-0 md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-hairline bg-bg-alt/70 text-[11px] font-semibold uppercase tracking-wider text-mute">
              <tr>
                <th scope="col" className="w-12 px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all leads"
                    className="size-4 rounded accent-primary-600"
                  />
                </th>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Phone / WhatsApp</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Age / Profession</th>
                <th scope="col" className="px-4 py-3">Capital</th>
                <th scope="col" className="px-4 py-3">Partner</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">UTM</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="h-12">
                    <td colSpan={11} className="px-4 py-2.5">
                      <Skeleton className="h-5 w-full" />
                    </td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={11} className="px-4 py-2">
                    <ErrorState message={error} onRetry={() => void fetchLeads()} bare />
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-2">
                    <EmptyState
                      title="No leads found"
                      description="No leads match your current filters."
                      icon={<Users className="size-5" strokeWidth={1.5} aria-hidden="true" />}
                      action={hasFilters ? <Button variant="secondary" size="sm" onClick={resetFilters}>Reset filters</Button> : undefined}
                      bare
                    />
                  </td>
                </tr>
              ) : (
                leads.map((lead) => {
                  const whatsappClean = lead.phone.replace(/[^\d]/g, "");
                  const isSelected = selectedIds.has(lead._id);

                  return (
                    <tr
                      key={lead._id}
                      className={`h-12 transition-colors duration-150 ${
                        isSelected ? "bg-primary-50/70" : "hover:bg-surface-hover"
                      }`}
                    >
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(lead._id)}
                          aria-label={`Select ${lead.name}`}
                          className="size-4 rounded accent-primary-600"
                        />
                      </td>

                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-mute tabular-nums">
                        <div>{new Date(lead.createdAt).toLocaleDateString()}</div>
                        <div className="text-[11px] text-faint">
                          {new Date(lead.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </td>

                      <td className="px-4 py-2.5 font-medium text-ink">
                        <div className="flex items-center gap-1.5">
                          <span>{lead.name}</span>
                          {lead.isDuplicate && <Badge variant="warn">DUP</Badge>}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-2.5">
                        <div className="flex items-center gap-1.5 font-mono text-xs text-ink">
                          <span>{lead.phone}</span>
                          <a
                            href={`https://wa.me/${whatsappClean}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-up transition-transform hover:scale-110"
                            title="Chat on WhatsApp"
                            aria-label={`Chat with ${lead.name} on WhatsApp`}
                          >
                            <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
                          </a>
                        </div>
                      </td>

                      <td className="max-w-[170px] truncate px-4 py-2.5 text-xs text-mute">
                        {lead.email}
                      </td>

                      <td className="px-4 py-2.5 text-xs">
                        <div className="font-medium text-ink">{lead.age} yrs</div>
                        <div className="text-mute">{lead.profession}</div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium text-ink">
                        {lead.capital}
                      </td>

                      <td className="whitespace-nowrap px-4 py-2.5">
                        <Badge variant={lead.source === "partner-page" ? "accent" : "mute"}>
                          {lead.partnerName}
                        </Badge>
                      </td>

                      <td className="whitespace-nowrap px-4 py-2.5">
                        <select
                          aria-label={`Status for ${lead.name}`}
                          value={lead.status}
                          onChange={(e) => handleStatusChange(lead._id, e.target.value as LeadStatus)}
                          className={`h-8 rounded-lg border px-2.5 text-xs font-semibold outline-none ${statusSelectClass(lead.status)}`}
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="joined">Joined</option>
                          <option value="not-interested">Not Interested</option>
                        </select>
                      </td>

                      <td className="px-4 py-2.5 text-xs text-mute">
                        {lead.utm_source ? (
                          <span className="rounded border border-hairline bg-bg px-1.5 py-0.5 font-mono text-[11px]">
                            {lead.utm_source}
                          </span>
                        ) : (
                          <span className="text-faint">—</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDetailDrawer(lead)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-mute transition hover:bg-bg-alt hover:text-ink"
                            title="View lead details"
                            aria-label="View lead details"
                          >
                            <Eye className="size-4" strokeWidth={1.5} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(lead)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-mute transition hover:bg-down-bg hover:text-down"
                            title="Delete lead"
                            aria-label="Delete lead"
                          >
                            <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-hairline px-5 py-3">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={totalLeads}
            pageSize={limit}
            onPageChange={setPage}
            itemLabel="leads"
          />
        </div>
      </Card>

      {/* Lead Detail Drawer */}
      <Drawer
        isOpen={!!activeLead}
        onClose={() => setActiveLead(null)}
        title={activeLead ? `Lead: ${activeLead.name}` : "Lead Details"}
      >
        {activeLead && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-bg/60 p-4">
              <div className="min-w-0">
                <h3 className="break-words text-base font-semibold text-ink">{activeLead.name}</h3>
                <p className="break-all text-xs text-mute">{activeLead.email}</p>
              </div>
              <Badge variant={statusBadgeVariant(activeLead.status)} dot>
                {activeLead.status}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-hairline bg-bg/50 p-3.5 sm:col-span-2">
                <span className="block text-xs font-medium text-mute">Phone (WhatsApp)</span>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="break-all font-mono text-xs font-semibold text-ink">{activeLead.phone}</span>
                  <a
                    href={`https://wa.me/${activeLead.phone.replace(/[^\d]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-up hover:underline"
                  >
                    Open Chat <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="rounded-xl border border-hairline bg-bg/50 p-3.5">
                <span className="block text-xs font-medium text-mute">Trading Capital</span>
                <span className="mt-1 block text-xs font-semibold text-ink">{activeLead.capital}</span>
              </div>

              <div className="rounded-xl border border-hairline bg-bg/50 p-3.5">
                <span className="block text-xs font-medium text-mute">Age &amp; Profession</span>
                <span className="mt-1 block text-xs font-semibold text-ink">
                  {activeLead.age} yrs · {activeLead.profession}
                </span>
              </div>

              <div className="rounded-xl border border-hairline bg-bg/50 p-3.5 sm:col-span-2">
                <span className="block text-xs font-medium text-mute">Country</span>
                <span className="mt-1 block text-xs font-semibold text-ink">{activeLead.country}</span>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-hairline bg-card p-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-mute">
                Attribution &amp; Partner Source
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="min-w-0">
                  <span className="block text-mute">Attributed Partner</span>
                  <span className="break-words font-semibold text-primary-700">{activeLead.partnerName}</span>
                </div>
                <div className="min-w-0">
                  <span className="block text-mute">Partner Slug</span>
                  <span className="break-all font-mono font-semibold text-ink">/{activeLead.partnerSlug}</span>
                </div>
                <div>
                  <span className="block text-mute">Source Channel</span>
                  <span className="capitalize text-ink">{activeLead.source}</span>
                </div>
                <div>
                  <span className="block text-mute">Device</span>
                  <span className="capitalize text-ink">{activeLead.device || "desktop"}</span>
                </div>
                {activeLead.utm_source && (
                  <div className="min-w-0">
                    <span className="block text-mute">UTM Source</span>
                    <span className="break-all font-mono text-ink">{activeLead.utm_source}</span>
                  </div>
                )}
                {activeLead.utm_medium && (
                  <div className="min-w-0">
                    <span className="block text-mute">UTM Medium</span>
                    <span className="break-all font-mono text-ink">{activeLead.utm_medium}</span>
                  </div>
                )}
                {activeLead.utm_campaign && (
                  <div className="min-w-0">
                    <span className="block text-mute">UTM Campaign</span>
                    <span className="break-all font-mono text-ink">{activeLead.utm_campaign}</span>
                  </div>
                )}
                {activeLead.referrer && (
                  <div className="col-span-2 min-w-0">
                    <span className="block text-mute">Referrer</span>
                    <span className="block truncate font-mono text-xs text-mute">{activeLead.referrer}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-mute">
                Lead Notes &amp; Follow-up History
              </label>
              <Textarea
                rows={4}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add notes about call discussion, trading experience, webinar attendance..."
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={handleSaveNotes} loading={savingNotes}>
                  {savingNotes ? "Saving..." : "Save Notes"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Lead"
        description={`Are you sure you want to delete lead "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete Lead"
        danger
        onConfirm={handleDeleteLead}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
