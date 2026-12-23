"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  ArrowRight,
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
  PageHeader,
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

export default function LeadsPage() {
  const { showToast } = useToast();

  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [totalLeads, setTotalLeads] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [partnerFilter, setPartnerFilter] = useState("all");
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

  const [partnersList, setPartnersList] = useState<{ slug: string; name: string }[]>([]);
  const [stateOptions, setStateOptions] = useState<string[]>(() => [...INDIAN_STATES, OUTSIDE_INDIA]);

  const [facets, setFacets] = useState<{ countries: string[]; professions: string[]; utmSources: string[] }>(() => ({
    countries: ["India"],
    professions: [...PROFESSION_OPTIONS],
    utmSources: [],
  }));
  // Only the newest request may update the table; a slow older one must not overwrite it.
  const requestSeq = useRef(0);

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

  /** Shared by the table request and the export link, so the CSV always matches what is on screen. */
  const applyFilterParams = useCallback((q: URLSearchParams) => {
    if (search.trim()) q.set("q", search.trim());
    if (partnerFilter !== "all") q.set("partnerSlug", partnerFilter);
    if (statusFilter !== "all") q.set("status", statusFilter);
    if (capitalFilter !== "all") q.set("capital", capitalFilter);
    if (stateFilter !== "all") q.set("state", stateFilter);
    if (experienceFilter !== "all") q.set("experience", experienceFilter);
    if (countryFilter !== "all") q.set("country", countryFilter);
    if (professionFilter !== "all") q.set("profession", professionFilter);
    if (sourceFilter !== "all") q.set("source", sourceFilter);
    if (deviceFilter !== "all") q.set("device", deviceFilter);
    if (duplicateFilter !== "all") q.set("duplicate", duplicateFilter);
    if (utmFilter !== "all") q.set("utm_source", utmFilter);
    if (minAge) q.set("minAge", minAge);
    if (maxAge) q.set("maxAge", maxAge);
    if (startDate) q.set("startDate", startDate);
    if (endDate) q.set("endDate", endDate);
  }, [search, partnerFilter, statusFilter, capitalFilter, stateFilter, experienceFilter, countryFilter, professionFilter, sourceFilter, deviceFilter, duplicateFilter, utmFilter, minAge, maxAge, startDate, endDate]);

  const fetchLeads = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });

      applyFilterParams(q);

      const res = await fetch(`/api/admin/leads?${q.toString()}`);
      const json = await res.json();
      if (seq !== requestSeq.current) return;
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to fetch leads");
      }
      setLeads(json.leads);
      if (Array.isArray(json.availableStates) && json.availableStates.length > 0) {
        setStateOptions(json.availableStates);
      }
      if (json.facets) setFacets(json.facets);
      setTotalLeads(json.pagination.total);
      setTotalPages(json.pagination.totalPages);
    } catch (e) {
      if (seq !== requestSeq.current) return;
      const msg = e instanceof Error ? e.message : "Failed to fetch leads";
      setError(msg);
      showToast(msg, "error");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [page, limit, applyFilterParams, showToast]);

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
    applyFilterParams(q);
    return `/api/admin/leads/export?${q.toString()}`;
  };

  const openDetailDrawer = (lead: LeadItem) => {
    setActiveLead(lead);
    setEditNotes(lead.notes || "");
  };

  const allSelected = leads.length > 0 && selectedIds.size === leads.length;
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
      key: "createdAt",
      header: "Date",
      render: (lead) => (
        <div className="whitespace-nowrap text-xs text-warm-gray tabular-nums">
          <div>{new Date(lead.createdAt).toLocaleDateString()}</div>
          <div className="text-[11px] text-ash-gray">
            {new Date(lead.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      ),
    },
    {
      key: "name",
      header: "Name",
      render: (lead) => (
        <div className="flex items-center gap-1.5 font-medium text-ink-black">
          <span>{lead.name}</span>
          {lead.isDuplicate && <Badge variant="warn">DUP</Badge>}
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone / WhatsApp",
      sortable: false,
      render: (lead) => {
        const whatsappClean = lead.phone.replace(/[^\d]/g, "");
        return (
          <div className="flex items-center gap-1.5 whitespace-nowrap font-mono text-xs text-ink-black" onClick={(e) => e.stopPropagation()}>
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
        );
      },
    },
    {
      key: "email",
      header: "Email",
      render: (lead) => <span className="block max-w-[170px] truncate text-xs text-warm-gray">{lead.email}</span>,
    },
    {
      key: "age",
      header: "Age / Profession",
      render: (lead) => (
        <div className="text-xs">
          <div className="font-medium text-ink-black">{lead.age} yrs</div>
          <div className="text-warm-gray">{lead.profession}</div>
        </div>
      ),
    },
    {
      key: "capital",
      header: "Capital",
      render: (lead) => <span className="whitespace-nowrap text-xs font-medium text-ink-black">{lead.capital}</span>,
    },
    {
      key: "state",
      header: "State / Experience",
      render: (lead) => (
        <div className="text-xs">
          <div className="whitespace-nowrap font-medium text-ink-black">{lead.state || "—"}</div>
          <div className="whitespace-nowrap text-warm-gray">{lead.experience || "—"}</div>
        </div>
      ),
    },
    {
      key: "partnerName",
      header: "Partner",
      render: (lead) => (
        <Badge variant={lead.source === "partner-page" ? "accent" : "mute"}>
          {lead.partnerName}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (lead) => (
        <div onClick={(e) => e.stopPropagation()}>
          <select
            aria-label={`Status for ${lead.name}`}
            value={lead.status}
            onChange={(e) => handleStatusChange(lead._id, e.target.value as LeadStatus)}
            className={`h-8 rounded-[6px] border px-2.5 text-xs font-medium outline-none ${statusSelectClass(lead.status)}`}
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
      key: "utm_source",
      header: "UTM",
      render: (lead) =>
        lead.utm_source ? (
          <span className="rounded border border-stone-border bg-stone-canvas px-1.5 py-0.5 font-mono text-[11px] text-warm-gray">
            {lead.utm_source}
          </span>
        ) : (
          <span className="text-ash-gray">—</span>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      sortable: false,
      render: (lead) => (
        <div className="inline-flex items-center gap-1 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => openDetailDrawer(lead)}
            className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
            title="View lead details"
            aria-label="View lead details"
          >
            <Eye className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(lead)}
            className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-down-bg hover:text-down"
            title="Delete lead"
            aria-label="Delete lead"
          >
            <Trash2 className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Captured"
        highlight="Leads"
        description={`${totalLeads.toLocaleString()} total captured webinar registrations across all sources.`}
      >
        <a href={getExportUrl()} download>
          <Button variant="soft" size="md" icon={<Download className="size-4" strokeWidth={1.35} aria-hidden="true" />}>
            Export Data
          </Button>
        </a>
      </PageHeader>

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
          error={error}
          onRetry={() => void fetchLeads()}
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
          emptyMessage="No leads match your current filters."
        />
      </div>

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

              <div className="rounded-xl border border-hairline bg-bg/50 p-3.5">
                <span className="block text-xs font-medium text-mute">Country &amp; State</span>
                <span className="mt-1 block text-xs font-semibold text-ink">
                  {activeLead.country}
                  {activeLead.state ? ` · ${activeLead.state}` : ""}
                </span>
              </div>

              <div className="rounded-xl border border-hairline bg-bg/50 p-3.5">
                <span className="block text-xs font-medium text-mute">Trading Experience</span>
                <span className="mt-1 block text-xs font-semibold text-ink">{activeLead.experience || "—"}</span>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-hairline bg-card p-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-mute">
                Attribution &amp; Partner Source
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="min-w-0">
                  <span className="block text-warm-gray">Attributed Partner</span>
                  <span className="break-words font-medium text-blue-edge">{activeLead.partnerName}</span>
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
