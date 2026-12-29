"use client";

import { useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Tabs } from "@/components/admin/AdminPrimitives";
import type { Column } from "@/components/admin/DataTable";
import { FilterBar, Loading, num, pct, rangeText, ServerTable, Shell, Stat, useFilters, useOptions, Val } from "@/components/hub/kit";
import { PortalAreaChart } from "@/components/portal/PortalCharts";
import { fmtDateTime, fmtDay } from "@/lib/app-time";
import type { ChannelReport, PartnerReport } from "@/lib/insights";
import { QUALITY_FORMULA, QUALITY_PARTS, type Quality } from "@/lib/quality";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiGet, useApi } from "@/lib/use-api";
import { Summary } from "./Summary";

const Score = ({ q }: { q: Quality }) => q.score === null ? <span className="text-xs text-warm-gray" title={`Needs at least 3 parts, ${q.used} available`}>Not available</span> : <span title={`Based on ${q.used} of ${QUALITY_PARTS.length} parts`}><Badge variant={q.score >= 60 ? "up" : q.score >= 30 ? "warn" : "down"}>{q.score}</Badge> <span className="text-xs text-warm-gray">{q.used}/{QUALITY_PARTS.length}</span></span>;

function ScoreParts({ q }: { q: Quality }) {
  return (
    <ul className="space-y-2 text-sm">
      {q.parts.map((p) => {
        const d = QUALITY_PARTS.find((x) => x.key === p.key)!;
        return <li key={p.key} className="flex justify-between gap-3"><span title={d.how}>{d.label}</span><span className="text-right text-warm-gray tabular-nums">{p.points === null ? "Not available" : `${p.value}% = ${p.points} of ${p.weight}`}</span></li>;
      })}
    </ul>
  );
}

const partnerColumns = (compare: string[], toggle: (r: PartnerReport) => void): Column<PartnerReport>[] => [
  { key: "compare", header: "", sortable: false, render: (r) => <input type="checkbox" className="size-4 accent-blue-signal" aria-label={`Compare ${r.name}`} checked={compare.includes(r.id)} onChange={() => toggle(r)} /> },
  { key: "name", header: "Partner", sortable: true, render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-warm-gray">{r.owner}</p></div> },
  { key: "channels", header: "Channels", sortable: true, numeric: true, render: (r) => r.channels && r.channelsWithData < r.channels ? <span title="Totals only include channels with data">{r.channels} <span className="text-xs text-warm-gray">({r.channelsWithData} with data)</span></span> : r.channels },
  { key: "followers", header: "Followers", sortable: true, numeric: true, render: (r) => <Val v={r.followers} /> },
  { key: "growth", header: "Growth", sortable: true, numeric: true, render: (r) => <Val v={r.growth} kind="signed" /> },
  { key: "views", header: "Views", sortable: true, numeric: true, render: (r) => <Val v={r.views} /> },
  { key: "engagementRate", header: "Engagement", sortable: true, numeric: true, render: (r) => <Val v={r.engagementRate} kind="pct" /> },
  { key: "retention7", header: "Stayed 7 days", sortable: true, numeric: true, render: (r) => <Val v={r.retention.d7.percent} kind="pct" /> },
  { key: "clicks", header: "Clicks", sortable: true, numeric: true, render: (r) => <Val v={r.uniqueClicks} /> },
  { key: "signups", header: "Registrations", sortable: true, numeric: true, render: (r) => <Val v={r.signups} /> },
  { key: "bynixSignups", header: "Bynix sign-ups", sortable: true, numeric: true, render: (r) => <Val v={r.bynixSignups} /> },
  { key: "score", header: "Quality", sortable: true, numeric: true, render: (r) => <Score q={r.quality} /> },
];
const channelColumns: Column<ChannelReport>[] = [
  { key: "title", header: "Channel", sortable: true, render: (r) => <div><p className="font-medium text-blue-signal">{r.title}</p><p className="text-xs text-warm-gray">{r.partner || r.owner}</p></div> },
  { key: "followers", header: "Followers", sortable: true, numeric: true, render: (r) => <Val v={r.followers} /> },
  { key: "growth", header: "Growth", sortable: true, numeric: true, render: (r) => <span title={r.growthSince ? `Since ${fmtDay(r.growthSince, true)}` : undefined}><Val v={r.growth} kind="signed" /></span> },
  { key: "joins", header: "Joined", sortable: true, numeric: true, render: (r) => <Val v={r.joins} /> },
  { key: "leaves", header: "Left", sortable: true, numeric: true, render: (r) => <Val v={r.leaves} /> },
  { key: "views", header: "Views", sortable: true, numeric: true, render: (r) => <Val v={r.views} /> },
  { key: "reactions", header: "Reactions", sortable: true, numeric: true, render: (r) => <Val v={r.reactions} /> },
  { key: "forwards", header: "Forwards", sortable: true, numeric: true, render: (r) => <Val v={r.forwards} /> },
  { key: "engagementRate", header: "Engagement", sortable: true, numeric: true, render: (r) => <Val v={r.engagementRate} kind="pct" /> },
  { key: "clicks", header: "Clicks", sortable: true, numeric: true, render: (r) => <Val v={r.uniqueClicks} /> },
  { key: "score", header: "Quality", sortable: true, numeric: true, render: (r) => <Score q={r.quality} /> },
];

interface Post { id: number; text: string; postedAt: string; views: number | null; reactions: number | null; forwards: number | null; engagementRate: number | null; reactionList: { emoji: string; count: number }[]; url: string | null }
const postColumns: Column<Post>[] = [
  { key: "text", header: "Post", sortable: false, render: (r) => <div className="max-w-72"><p className="line-clamp-2 text-sm">{r.text || "(media)"}</p>{r.url && <a className="text-xs text-blue-signal hover:underline" href={r.url} target="_blank" rel="noreferrer">Open</a>}</div> },
  { key: "postedAt", header: "Posted", sortable: true, render: (r) => fmtDateTime(r.postedAt) },
  { key: "views", header: "Views", sortable: true, numeric: true, render: (r) => <Val v={r.views} /> },
  { key: "reactions", header: "Reactions", sortable: true, numeric: true, render: (r) => <span title={r.reactionList.map((x) => `${x.emoji} ${x.count}`).join("  ")}><Val v={r.reactions} /></span> },
  { key: "forwards", header: "Forwards", sortable: true, numeric: true, render: (r) => <Val v={r.forwards} /> },
  { key: "engagementRate", header: "Engagement", sortable: true, numeric: true, render: (r) => <Val v={r.engagementRate} kind="pct" /> },
];
interface Detail { channel: ChannelReport & { joinsTrackedSince: string | null }; range: { from: string; to: string }; days: { day: string; followers: number | null; joins: number | null; leaves: number | null; views: number | null }[] }

function ChannelView({ id, query, back }: { id: string; query: string; back: () => void }) {
  const range = new URLSearchParams([...new URLSearchParams(query)].filter(([k]) => ["range", "from", "to"].includes(k))).toString();
  const { data, error, reload } = useApi<Detail>(`/api/admin/insights/channels/${id}?${range}`);
  if (!data || error) return <Loading error={error} retry={reload} />;
  const c = data.channel;
  const followers = data.days.filter((d) => d.followers !== null);
  const moves = data.days.filter((d) => d.joins !== null);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0"><h2 className="truncate text-lg font-semibold">{c.title}</h2><p className="text-xs text-warm-gray">{rangeText(data.range)}. {c.syncedAt ? `Views updated ${fmtDateTime(c.syncedAt)}` : "Views need a Telegram account that is an admin of this channel"}{c.problem ? `. ${c.problem}` : ""}</p></div>
        <Button variant="secondary" size="sm" onClick={back}>All channels</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Followers" now={c.followers} before={c.previous.followers} />
        <Stat label="Growth" now={c.growth} kind="signed" note={c.growthSince ? `Since ${fmtDay(c.growthSince, true)}` : "Needs two daily snapshots"} />
        <Stat label="Joined" now={c.joins} note={c.joinsTrackedSince ? `Tracked since ${fmtDateTime(c.joinsTrackedSince)}` : undefined} />
        <Stat label="Left" now={c.leaves} />
        <Stat label="Views" now={c.views} before={c.previous.views} note={`${num(c.posts)} posts`} />
        <Stat label="Views per post" now={c.avgViews} />
        <Stat label="Reactions" now={c.reactions} note={`Rate: ${pct(c.reactionRate)}`} />
        <Stat label="Forwards" now={c.forwards} />
        <Stat label="Engagement rate" now={c.engagementRate} kind="pct" tooltip="Reactions and forwards ÷ views" />
        {([["1 day", c.retention.d1], ["7 days", c.retention.d7], ["30 days", c.retention.d30]] as const).map(([l, r]) => <Stat key={l} label={`Stayed ${l}`} now={r.percent} kind="pct" note={r.joined ? `${r.stayed} of ${r.joined} new members` : "No members old enough yet"} />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader title="Followers" />{followers.length > 1 ? <PortalAreaChart data={followers.map((d) => ({ label: fmtDay(d.day), fullLabel: fmtDay(d.day, true), value: d.followers! }))} seriesLabel="Followers" /> : <EmptyState bare title="Not available yet" description="The chart appears after two daily snapshots." />}</Card>
        <Card><CardHeader title="Joined and left" />{moves.length ? <PortalAreaChart data={moves.map((d) => ({ label: fmtDay(d.day), fullLabel: fmtDay(d.day, true), value: d.joins!, secondary: d.leaves ?? 0 }))} seriesLabel="Joined" secondaryLabel="Left" /> : <EmptyState bare title="Not available" description="Joins are tracked once a bot is an admin of the channel." />}</Card>
      </div>
      <Card><CardHeader title="Quality score" description={c.quality.score === null ? "Not enough data for a score" : `${c.quality.score} of 100, based on ${c.quality.used} of ${QUALITY_PARTS.length} parts`} /><ScoreParts q={c.quality} /><p className="mt-3 text-xs text-warm-gray">{QUALITY_FORMULA}</p></Card>
      <ServerTable<Post> url={`/api/admin/insights/channels/${id}`} query={`${range}&view=posts`} columns={postColumns} defaultSort="postedAt" empty="No posts recorded in this period." searchPlaceholder="Search posts" />
    </div>
  );
}

const LINES: [string, (r: PartnerReport) => string][] = [
  ["Channels", (r) => String(r.channels)], ["Followers", (r) => num(r.followers)], ["Views", (r) => num(r.views)], ["Views per follower", (r) => pct(r.viewRate)], ["Reaction rate", (r) => pct(r.reactionRate)], ["Engagement rate", (r) => pct(r.engagementRate)],
  ["Stayed 1 day", (r) => pct(r.retention.d1.percent)], ["Stayed 7 days", (r) => pct(r.retention.d7.percent)], ["Stayed 30 days", (r) => pct(r.retention.d30.percent)], ["Unique clicks", (r) => num(r.uniqueClicks)], ["Registrations", (r) => num(r.signups)], ["Bynix sign-ups", (r) => num(r.bynixSignups)], ["Quality score", (r) => num(r.quality.score)],
];

export type Role = "admin" | "subadmin" | "trader";

/** Sub-admins have no broadcast summary; traders have nothing but it. The APIs enforce the same. */
export function AnalyticsClient({ role }: { role: Role }) {
  const trader = role === "trader";
  const { data: options } = useOptions(!trader);
  const { filters, set, query, tab } = useFilters();
  const [open, setOpen] = useState("");
  const [compare, setCompare] = useState<string[]>([]);
  const ids = compare.join(",");
  const range = new URLSearchParams(query);
  const compared = useQuery({
    queryKey: ["api", "compare", ids, query],
    enabled: ids !== "",
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const one = async (id: string) => {
        const p = new URLSearchParams([["partner", id], ...(["range", "from", "to"] as const).filter((k) => range.get(k)).map((k) => [k, range.get(k)!])]);
        return (await apiGet<{ rows: PartnerReport[] }>(`/api/admin/insights/partners?${p}`)).rows[0];
      };
      return (await Promise.all(ids.split(",").map(one))).filter(Boolean);
    },
  });
  const tabs = [
    ...(role === "subadmin" ? [] : [{ value: "summary", label: "Summary" }]),
    ...(trader ? [] : [{ value: "channels", label: "Channels" }, { value: "partners", label: "Partners" }]),
  ];
  const view = tabs.some((t) => t.value === tab) ? tab : tabs[0].value;
  return (
    <Shell>
      <PageHeader title="Analytics" description="Followers, views and traffic quality from Telegram and our own links." />
      {tabs.length > 1 && <Tabs value={view} onChange={(t) => { setOpen(""); set({ tab: t === tabs[0].value ? "" : t }); }} items={tabs} />}
      {view !== "summary" && <FilterBar options={options} filters={filters} set={set} />}
      {view === "summary" ? <Summary trader={trader} /> : view === "partners" ? (
        <>
          <ServerTable<PartnerReport> url="/api/admin/insights/partners" query={query} defaultSort="signups" empty="No partners match these filters." searchPlaceholder="Search partners"
            columns={partnerColumns(compare, (r) => setCompare((c) => (c.includes(r.id) ? c.filter((x) => x !== r.id) : [...c, r.id].slice(-4))))} />
          {compare.length > 1 && compared.data && (
            <Card>
              <CardHeader title="Side by side" description="Up to 4 partners" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-sm">
                  <thead><tr><th className="p-2 text-left font-medium text-warm-gray">Measure</th>{compared.data.map((r) => <th key={r.id} className="p-2 text-right font-semibold">{r.name}</th>)}</tr></thead>
                  <tbody>{LINES.map(([l, f]) => <tr key={l} className="border-t border-stone-border"><td className="p-2 text-warm-gray">{l}</td>{compared.data!.map((r) => <td key={r.id} className="p-2 text-right tabular-nums">{f(r)}</td>)}</tr>)}</tbody>
                </table>
              </div>
            </Card>
          )}
          <p className="text-xs text-warm-gray">Tick two or more partners to compare them. Quality score: {QUALITY_FORMULA}</p>
        </>
      ) : open ? <ChannelView id={open} query={query} back={() => setOpen("")} /> : (
        <>
          <ServerTable<ChannelReport> url="/api/admin/insights/channels" query={query} columns={channelColumns} defaultSort="followers" empty="No connected channels match these filters." onRowClick={(r) => setOpen(r.id)} searchPlaceholder="Search channels" />
          <p className="text-xs text-warm-gray">Telegram does not tell us who saw a post, only how many views it has. Click a channel for its posts.</p>
        </>
      )}
    </Shell>
  );
}
