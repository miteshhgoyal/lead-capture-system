"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import {
  Download,
  Eye,
  MessageCircle,
  Trash2,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  NativeSelect,
  Pagination,
  SearchInput,
  Skeleton,
  Textarea,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { Drawer } from "@/components/admin/Drawer";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { UnifiedFilterBar, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { CAPITAL_OPTIONS, EXPERIENCE_OPTIONS, INDIAN_STATES, OUTSIDE_INDIA, PROFESSION_OPTIONS, type LeadStatus } from "@/lib/validation/lead";
import { LEAD_AGE_MAX, LEAD_AGE_MIN } from "@/lib/validation/lead-client";
import { api, useOptions } from "@/components/hub/kit";
import { fmtDate, fmtDateTime, fmtTime } from "@/lib/app-time";
import { useApi } from "@/lib/use-api";
import { useDebounced } from "@/lib/use-debounced";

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
  state?: string;
  experience?: string;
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
    ? "border-blue-edge/35 bg-blue-wash/60 text-primary-800"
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

interface LeadList {
  leads: LeadItem[];
  availableStates?: string[];
  facets?: { countries: string[]; professions: string[]; utmSources: string[] };
  pagination: { total: number; totalPages: number };
}

export function LeadsList() {
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  // Filters
  const [search, setSearch] = useState("");
  // Arriving from Partners (?partnerSlug=...) starts with that partner chosen.
  const linkedPartner = useSearchParams().get("partnerSlug");
  const [partnerFilter, setPartnerFilter] = useState(linkedPartner || "all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [capitalFilter, setCapitalFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [minAge, setMinAge] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [professionFilter, setProfessionFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [duplicateFilter, setDuplicateFilter] = useState("all");
  const [utmFilter, setUtmFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Selection & Bulk
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<LeadStatus>("contacted");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Lead Detail Drawer
  const [activeLead, setActiveLead] = useState<LeadItem | null>(null);
  const [editNotes, setEditNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  // Delete Target
  const [deleteTarget, setDeleteTarget] = useState<LeadItem | null>(null);

  const partnersList = useOptions().data?.partners ?? [];
  // Typed values wait for a pause, so one search is one request.
  const q = useDebounced(search.trim());
  const ageFrom = useDebounced(minAge);
  const ageTo = useDebounced(maxAge);

  /** Shared by the table request and the export link, so the CSV always matches what is on screen. */
  const applyFilterParams = useCallback((out: URLSearchParams) => {
    if (q) out.set("q", q);
    if (partnerFilter !== "all") out.set("partnerSlug", partnerFilter);
    if (statusFilter !== "all") out.set("status", statusFilter);
    if (capitalFilter !== "all") out.set("capital", capitalFilter);
    if (stateFilter !== "all") out.set("state", stateFilter);
    if (experienceFilter !== "all") out.set("experience", experienceFilter);
    if (countryFilter !== "all") out.set("country", countryFilter);
    if (professionFilter !== "all") out.set("profession", professionFilter);
    if (sourceFilter !== "all") out.set("source", sourceFilter);
    if (deviceFilter !== "all") out.set("device", deviceFilter);
    if (duplicateFilter !== "all") out.set("duplicate", duplicateFilter);
    if (utmFilter !== "all") out.set("utm_source", utmFilter);
    if (ageFrom) out.set("minAge", ageFrom);
    if (ageTo) out.set("maxAge", ageTo);
    if (startDate) out.set("startDate", startDate);
    if (endDate) out.set("endDate", endDate);
  }, [q, partnerFilter, statusFilter, capitalFilter, stateFilter, experienceFilter, countryFilter, professionFilter, sourceFilter, deviceFilter, duplicateFilter, utmFilter, ageFrom, ageTo, startDate, endDate]);

  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  applyFilterParams(params);
  const url = `/api/admin/leads?${params.toString()}`;
  const { data, loading, fetching, error, reload, mutate } = useApi<LeadList>(url);
  // A selection belongs to the rows it was made on: never carry it to another page or filter.
  const [selectedOn, setSelectedOn] = useState(url);
  if (selectedOn !== url) {
    setSelectedOn(url);
    setSelectedIds(new Set());
  }
  const leads = data?.leads ?? [];
  const totalLeads = data?.pagination.total ?? 0;
  const totalPages = data?.pagination.totalPages ?? 1;
  const stateOptions = data?.availableStates?.length ? data.availableStates : [...INDIAN_STATES, OUTSIDE_INDIA];
  const facets = data?.facets ?? { countries: ["India"], professions: [...PROFESSION_OPTIONS], utmSources: [] };
  const patchLead = (id: string, change: Partial<LeadItem>) => mutate((d) => ({ ...d, leads: d.leads.map((l) => (l._id === id ? { ...l, ...change } : l)) }));

  const failed = (e: unknown, what: string) => showToast(e instanceof Error ? e.message : what, "error");

  const handleStatusChange = async (leadId: string, newStatus: LeadStatus) => {
    try {
      await api(`/api/admin/leads/${leadId}`, { method: "PATCH", body: { status: newStatus } });
      patchLead(leadId, { status: newStatus });
      setActiveLead((prev) => (prev?._id === leadId ? { ...prev, status: newStatus } : prev));
      showToast(`Lead status updated to "${newStatus}"`, "success");
      void reload();
    } catch (e) {
      failed(e, "Failed to update status");
    }
  };

  const handleSaveNotes = async () => {
    if (!activeLead) return;
    setSavingNotes(true);
    try {
      await api(`/api/admin/leads/${activeLead._id}`, { method: "PATCH", body: { notes: editNotes } });
      patchLead(activeLead._id, { notes: editNotes });
      setActiveLead((prev) => (prev ? { ...prev, notes: editNotes } : null));
      showToast("Notes updated", "success");
      void reload();
    } catch (e) {
      failed(e, "Failed to update notes");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!deleteTarget) return;
    try {
      await api(`/api/admin/leads/${deleteTarget._id}`, { method: "DELETE" });
      mutate((d) => ({ ...d, leads: d.leads.filter((l) => l._id !== deleteTarget._id) }));
      showToast("Lead deleted", "success");
      void reload();
    } catch (e) {
      failed(e, "Failed to delete lead");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleBulkStatusUpdate = async () => {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    try {
      const done = await api<{ modifiedCount: number }>("/api/admin/leads", { method: "PATCH", body: { ids: [...selectedIds], status: bulkStatus } });
      showToast(`Updated ${done.modifiedCount} leads to "${bulkStatus}"`, "success");
      setSelectedIds(new Set());
      void reload();
    } catch (e) {
      failed(e, "Bulk update failed");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    setBulkBusy(true);
    try {
      const done = await api<{ deletedCount: number }>("/api/admin/leads", { method: "DELETE", body: { ids: [...selectedIds] } });
      showToast(`Deleted ${done.deletedCount} leads`, "success");
      setSelectedIds(new Set());
      void reload();
    } catch (e) {
      failed(e, "Bulk delete failed");
    } finally {
      setBulkBusy(false);
      setConfirmBulkDelete(false);
    }
  };

  const toggleSelectAll = () => {
    if (allSelected) {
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
    applyFilterParams(q);
    return `/api/admin/leads/export?${q.toString()}`;
  };

  const openDetailDrawer = (lead: LeadItem) => {
    setActiveLead(lead);
    setEditNotes(lead.notes || "");
  };

  const allSelected = leads.length > 0 && leads.every((l) => selectedIds.has(l._id));
  const hasFilters = Boolean(
    search || minAge || maxAge || startDate || endDate ||
    [partnerFilter, statusFilter, capitalFilter, stateFilter, experienceFilter, countryFilter, professionFilter, sourceFilter, deviceFilter, duplicateFilter, utmFilter].some((v) => v !== "all")
  );

  const resetFilters = () => {
    setSearch("");
    setPartnerFilter("all");
    setStatusFilter("all");
    setCapitalFilter("all");
    setStateFilter("all");
    setExperienceFilter("all");
    setMinAge("");
    setMaxAge("");
    setCountryFilter("all");
    setProfessionFilter("all");
    setSourceFilter("all");
    setDeviceFilter("all");
    setDuplicateFilter("all");
    setUtmFilter("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const leadFilters: UnifiedFilterDef[] = [
    {
      kind: "select",
      key: "partner",
      label: "Partner",
      emptyValue: "all",
      emptyLabel: "All Partners",
      value: partnerFilter,
      onChange: (v) => {
        setPartnerFilter(v);
        setPage(1);
      },
      searchable: true,
      options: [
        { value: "direct", label: "Direct (No Partner)" },
        ...partnersList.map((p) => ({ value: p.slug, label: p.name, sublabel: `/${p.slug}` })),
      ],
    },
    {
      kind: "select",
      key: "status",
      label: "Status",
      emptyValue: "all",
      emptyLabel: "All Statuses",
      value: statusFilter,
      onChange: (v) => {
        setStatusFilter(v);
        setPage(1);
      },
      options: [
        { value: "new", label: "New" },
        { value: "contacted", label: "Contacted" },
        { value: "joined", label: "Joined" },
        { value: "not-interested", label: "Not Interested" },
      ],
    },
    {
      kind: "select",
      key: "capital",
      label: "Capital",
      emptyValue: "all",
      emptyLabel: "All Capital Ranges",
      value: capitalFilter,
      onChange: (v) => {
        setCapitalFilter(v);
        setPage(1);
      },
      options: CAPITAL_OPTIONS.map((c) => ({ value: c, label: c })),
    },
    {
      kind: "numberrange",
      key: "age",
      label: "Age",
      min: minAge,
      max: maxAge,
      minLabel: "Age from (≥)",
      maxLabel: "Age up to (≤)",
      limitMin: LEAD_AGE_MIN,
      limitMax: LEAD_AGE_MAX,
      onChange: (nextMin, nextMax) => {
        setMinAge(nextMin);
        setMaxAge(nextMax);
        setPage(1);
      },
      presets: [
        { label: "18 – 24", min: "18", max: "24" },
        { label: "25 – 34", min: "25", max: "34" },
        { label: "35 – 44", min: "35", max: "44" },
        { label: "45 – 54", min: "45", max: "54" },
        { label: "≥ 55", min: "55", max: "" },
      ],
    },
    {
      kind: "select",
      key: "country",
      label: "Country",
      emptyValue: "all",
      emptyLabel: "All Countries",
      searchable: true,
      value: countryFilter,
      onChange: (v) => {
        setCountryFilter(v);
        // States belong to a country, so a leftover state would match nothing.
        setStateFilter("all");
        setPage(1);
      },
      options: facets.countries.map((v) => ({ value: v, label: v })),
    },
    {
      kind: "select",
      key: "state",
      label: "State",
      emptyValue: "all",
      emptyLabel: "All States",
      searchable: true,
      value: stateFilter,
      onChange: (v) => {
        setStateFilter(v);
        setPage(1);
      },
      options: stateOptions.map((s) => ({ value: s, label: s })),
    },
    {
      kind: "select",
      key: "experience",
      label: "Experience",
      emptyValue: "all",
      emptyLabel: "All Experience",
      value: experienceFilter,
      onChange: (v) => {
        setExperienceFilter(v);
        setPage(1);
      },
      options: EXPERIENCE_OPTIONS.map((e) => ({ value: e, label: e })),
    },
    {
      kind: "daterange",
      key: "created",
      label: "Created",
      from: startDate,
      to: endDate,
      onChange: (f, t) => {
        setStartDate(f);
        setEndDate(t);
        setPage(1);
      },
    },
    {
      kind: "select",
      key: "profession",
      label: "Profession",
      emptyValue: "all",
      emptyLabel: "All Professions",
      value: professionFilter,
      onChange: (v) => {
        setProfessionFilter(v);
        setPage(1);
      },
      options: facets.professions.map((v) => ({ value: v, label: v })),
      section: "more",
    },
    {
      kind: "select",
      key: "duplicate",
      label: "Duplicates",
      emptyValue: "all",
      emptyLabel: "All Leads",
      value: duplicateFilter,
      onChange: (v) => {
        setDuplicateFilter(v);
        setPage(1);
      },
      options: [
        { value: "no", label: "Hide duplicates" },
        { value: "yes", label: "Only duplicates" },
      ],
      section: "more",
    },
    {
      kind: "select",
      key: "source",
      label: "Source",
      emptyValue: "all",
      emptyLabel: "All Sources",
      value: sourceFilter,
      onChange: (v) => {
        setSourceFilter(v);
        setPage(1);
      },
      options: [
        { value: "partner-page", label: "Partner page" },
        { value: "direct", label: "Direct" },
        { value: "webhook", label: "Webhook" },
      ],
      section: "more",
    },
    {
      kind: "select",
      key: "device",
      label: "Device",
      emptyValue: "all",
      emptyLabel: "All Devices",
      value: deviceFilter,
      onChange: (v) => {
        setDeviceFilter(v);
        setPage(1);
      },
      options: [
        { value: "mobile", label: "Mobile" },
        { value: "desktop", label: "Desktop" },
        { value: "tablet", label: "Tablet" },
      ],
      section: "more",
    },
    {
      kind: "select",
      key: "utm",
      label: "UTM Source",
      emptyValue: "all",
      emptyLabel: "All UTM Sources",
      value: utmFilter,
      onChange: (v) => {
        setUtmFilter(v);
        setPage(1);
      },
      options: facets.utmSources.map((v) => ({ value: v, label: v })),
      section: "more",
    },
  ];

  const leadColumns: Column<LeadItem>[] = [
    {
      key: "name",
      header: "Lead",
      sortable: false,
      render: (lead) => (
        <div className="min-w-40">
          <div className="flex items-center gap-1.5 font-medium text-ink-black">
            <span className="max-w-52 truncate">{lead.name}</span>
            {lead.isDuplicate && <Badge variant="warn">DUP</Badge>}
          </div>
          <div className="max-w-52 truncate text-xs text-warm-gray" title={lead.email}>{lead.email}</div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      sortable: false,
      render: (lead) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap font-mono text-xs text-ink-black" onClick={(e) => e.stopPropagation()}>
          <span>{lead.phone}</span>
          <a
            href={`https://wa.me/${lead.phone.replace(/[^\d]/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-up transition-transform hover:scale-110"
            title="Chat on WhatsApp"
            aria-label={`Chat with ${lead.name} on WhatsApp`}
          >
            <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </a>
        </div>
      ),
    },
    {
      key: "capital",
      header: "Profile",
      sortable: false,
      render: (lead) => (
        <div className="min-w-32 text-xs">
          <div className="font-medium text-ink-black">{lead.capital}</div>
          <div className="text-warm-gray">{[`${lead.age} yrs`, lead.profession, lead.state].filter(Boolean).join(" · ")}</div>
        </div>
      ),
    },
    {
      key: "partnerName",
      header: "Source",
      sortable: false,
      render: (lead) => (
        <div className="text-xs">
          <div className="max-w-36 truncate font-medium text-ink-black">{lead.partnerName}</div>
          {lead.utm_source && <div className="max-w-36 truncate text-warm-gray">via {lead.utm_source}</div>}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Date",
      sortable: false,
      render: (lead) => (
        <div className="whitespace-nowrap text-xs tabular-nums">
          <div className="text-ink-black">{fmtDate(lead.createdAt)}</div>
          <div className="text-warm-gray">{fmtTime(lead.createdAt)}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: false,
      render: (lead) => (
        <div onClick={(e) => e.stopPropagation()}>
          <select
            aria-label={`Status for ${lead.name}`}
            value={lead.status}
            onChange={(e) => handleStatusChange(lead._id, e.target.value as LeadStatus)}
            className={`h-8 rounded-[6px] border px-2 text-xs font-medium outline-none ${statusSelectClass(lead.status)}`}
          >
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="joined">Joined</option>
            <option value="not-interested">Not Interested</option>
          </select>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      sortable: false,
      render: (lead) => (
        <div onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDeleteTarget(lead)}
            className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-down-bg hover:text-down"
            title="Delete lead"
            aria-label={`Delete ${lead.name}`}
          >
            <Trash2 className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-warm-gray">{`${totalLeads.toLocaleString("en-IN")} ${hasFilters ? "matching registrations" : "registrations"}. Click a row for full details.`}</p>
        <a href={getExportUrl()} download>
          <Button variant="soft" size="md" icon={<Download className="size-4" strokeWidth={1.35} aria-hidden="true" />}>
            Export Data
          </Button>
        </a>
      </div>

      {/* Mobile Search & Filters */}
      <Card className="space-y-3 p-4 md:hidden">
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
        <UnifiedFilterBar
          filters={leadFilters}
          onClearAll={resetFilters}
          className="border-t-0 pt-0"
        />
      </Card>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-col gap-3 rounded-[10px] border border-blue-edge/35 bg-blue-wash/35 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink-black">
            <span className="flex size-6 items-center justify-center rounded-full bg-soot text-xs font-medium text-pure-white tabular-nums">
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
            <Button size="sm" onClick={handleBulkStatusUpdate} loading={bulkBusy && !confirmBulkDelete}>
              Apply Status
            </Button>
            <Button size="sm" variant="danger" onClick={() => setConfirmBulkDelete(true)} disabled={bulkBusy}>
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
          <ErrorState message={error} onRetry={() => void reload()} />
        ) : leads.length === 0 ? (
          <EmptyState
            title={hasFilters ? "No leads match these filters" : "No leads yet"}
            description={hasFilters ? "Change or reset the filters to see more." : "New registrations appear here."}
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
                  className={`rounded-[10px] border bg-pure-white p-4 shadow-seline-md ${
                    isSelected ? "border-blue-edge bg-blue-wash/25" : "border-stone-border"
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
                        {fmtDateTime(lead.createdAt)}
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
                      {lead.state && <span>{lead.state}</span>}
                      {lead.experience && <span>{lead.experience}</span>}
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
      <div className="hidden md:block">
        <DataTable<LeadItem>
          columns={leadColumns}
          data={leads}
          total={totalLeads}
          page={page}
          pageSize={limit}
          loading={loading}
          isFetching={fetching}
          error={error}
          onRetry={() => void reload()}
          getRowId={(l) => l._id}
          selectedIds={Array.from(selectedIds)}
          onSelectionChange={(ids) => setSelectedIds(new Set(ids))}
          onRowClick={(lead) => openDetailDrawer(lead)}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setLimit(n);
            setPage(1);
          }}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by name, phone, email…"
          toolbar={<UnifiedFilterBar filters={leadFilters} onClearAll={resetFilters} />}
          emptyMessage={hasFilters ? "No leads match these filters." : "No leads yet."}
        />
      </div>

      {/* Lead details */}
      <Drawer
        size="xl"
        isOpen={!!activeLead}
        dirty={!!activeLead && editNotes !== (activeLead.notes || "")}
        onClose={() => setActiveLead(null)}
        title={activeLead ? `Lead: ${activeLead.name}` : "Lead Details"}
        description={activeLead?.email}
      >
        {activeLead && (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              <Fact label="Status">
                <Badge variant={statusBadgeVariant(activeLead.status)} dot>
                  {activeLead.status}
                </Badge>
              </Fact>
              <Fact label="Phone (WhatsApp)">
                <span className="font-mono">{activeLead.phone}</span>{" "}
                <a
                  href={`https://wa.me/${activeLead.phone.replace(/[^\d]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-up hover:underline"
                >
                  Open Chat
                </a>
              </Fact>
              <Fact label="Trading Capital">{activeLead.capital}</Fact>
              <Fact label="Age & Profession">
                {activeLead.age} yrs · {activeLead.profession}
              </Fact>
              <Fact label="Country & State">
                {activeLead.country}
                {activeLead.state ? ` · ${activeLead.state}` : ""}
              </Fact>
              <Fact label="Trading Experience">{activeLead.experience || "—"}</Fact>
            </dl>

            <div className="border-t border-stone-border pt-3">
              <h4 className="mb-2 text-sm font-semibold text-ink-black">Source</h4>
              <dl className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                <Fact label="Attributed Partner">{activeLead.partnerName}</Fact>
                <Fact label="Partner Slug">/{activeLead.partnerSlug}</Fact>
                <Fact label="Source Channel">
                  <span className="capitalize">{activeLead.source}</span>
                </Fact>
                <Fact label="Device">
                  <span className="capitalize">{activeLead.device || "desktop"}</span>
                </Fact>
                {activeLead.utm_source && <Fact label="UTM Source">{activeLead.utm_source}</Fact>}
                {activeLead.utm_medium && <Fact label="UTM Medium">{activeLead.utm_medium}</Fact>}
                {activeLead.utm_campaign && <Fact label="UTM Campaign">{activeLead.utm_campaign}</Fact>}
                {activeLead.referrer && <Fact label="Referrer">{activeLead.referrer}</Fact>}
              </dl>
            </div>

            <div className="space-y-2 border-t border-stone-border pt-3">
              <label className="block text-sm font-semibold text-ink-black">
                Notes
                <Textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Call discussion, trading experience, webinar attendance…"
                  className="mt-1.5 font-normal"
                />
              </label>
              <div className="flex justify-end">
                <Button size="sm" onClick={handleSaveNotes} loading={savingNotes}>
                  {savingNotes ? "Saving..." : "Save Notes"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={confirmBulkDelete}
        title={`Delete ${selectedIds.size} ${selectedIds.size === 1 ? "lead" : "leads"}?`}
        description="The selected leads are removed for good. This cannot be undone."
        confirmText="Delete leads"
        danger
        loading={bulkBusy}
        onConfirm={() => void handleBulkDelete()}
        onCancel={() => setConfirmBulkDelete(false)}
      />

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

/** One labelled value of a record. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-warm-gray">{label}</dt>
      <dd className="break-words text-sm font-medium text-ink-black">{children}</dd>
    </div>
  );
}
