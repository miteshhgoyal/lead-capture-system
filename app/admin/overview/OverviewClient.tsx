"use client";

import Link from "next/link";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/admin/AdminPrimitives";
import { FilterBar, Loading, rangeText, Shell, Stat, useFilters, useOptions } from "@/components/hub/kit";
import { PortalAreaChart } from "@/components/portal/PortalCharts";
import { fmtDateTime, fmtDay } from "@/lib/app-time";
import type { DayPoint, Period } from "@/lib/insights";
import { useApi } from "@/lib/use-api";

interface Overview {
  range: { from: string; to: string };
  previousRange: { from: string; to: string };
  totals: { subadmins: number; partners: number; activePartners: number; channels: number; subscribers: { active: number; blocked: number } | null };
  now: Period;
  before: Period;
  series: DayPoint[];
  upcoming: { id: string; text: string; scheduledAt: string; total: number }[];
}

/** `embedded` in the admin's Dashboard; on its own it is the sub-admin's. */
export function OverviewClient({ embedded = false }: { embedded?: boolean }) {
  const { data: options } = useOptions();
  const { filters, set, query } = useFilters();
  const { data, error, loading, reload } = useApi<Overview>(`/api/admin/insights/overview?${query}`);
  const followers = (data?.series ?? []).filter((d) => d.followers !== null);
  return (
    <Shell>
      {!embedded && <PageHeader title="Dashboard" description={!options ? undefined : !options.viewer.all ? "Everything about you and the people below you." : "All sub-admins, partners and channels."} />}
      <FilterBar options={options} filters={filters} set={set} />
      {!data || error ? <Loading error={error} retry={reload} /> : (
        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <p className="text-xs text-warm-gray">{rangeText(data.range)}, compared with {rangeText(data.previousRange)}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Partners" now={data.totals.partners} note={`${data.totals.activePartners} active, ${data.now.newPartners} new`} />
            <Stat label="Sub-admins below" now={data.totals.subadmins} note="In the team tree" />
            <Stat label="Channels" now={data.totals.channels} note="Connected now" />
            <Stat label="Bot subscribers" now={data.totals.subscribers?.active ?? null} note={data.totals.subscribers ? `${data.totals.subscribers.blocked} blocked the bot, ${data.now.newSubscribers} new` : undefined} />
            <Stat label="Registrations" now={data.now.signups} before={data.before.signups} />
            <Stat label="Link clicks" now={data.now.clicks} before={data.before.clicks} tooltip={`${data.now.uniqueClicks} different visitors per day`} />
            <Stat label="Bynix clicks" now={data.now.bynixClicks} before={data.before.bynixClicks} />
            <Stat label="Bynix sign-ups" now={data.now.bynixSignups} before={data.before.bynixSignups} tooltip="Confirmed by the user" />
            <Stat label="Messages delivered" now={data.now.messagesSent} before={data.before.messagesSent} />
            <Stat label="Messages failed" now={data.now.messagesFailed} note={`Before: ${data.before.messagesFailed}`} />
            <Stat label="Channel followers" now={data.now.followers} before={data.before.followers} />
            <Stat label="Post views" now={data.now.views} before={data.before.views} />
          </div>
          <div className="grid gap-4 *:min-w-0 lg:grid-cols-2">
            <Card>
              <CardHeader title="Clicks and registrations" />
              <PortalAreaChart data={data.series.map((d) => ({ label: fmtDay(d.day), fullLabel: fmtDay(d.day, true), value: d.clicks, secondary: d.signups }))} seriesLabel="Clicks" secondaryLabel="Registrations" />
            </Card>
            <Card>
              <CardHeader title="Followers" description="From daily snapshots" />
              {followers.length > 1 ? <PortalAreaChart data={followers.map((d) => ({ label: fmtDay(d.day), fullLabel: fmtDay(d.day, true), value: d.followers! }))} seriesLabel="Followers" /> : <EmptyState bare title="Not available yet" description="The chart appears after two daily snapshots." />}
            </Card>
          </div>
          <Card>
            <CardHeader title="Next scheduled messages" action={<Link className="text-sm font-medium text-blue-signal hover:underline" href="/admin/messages">All messages</Link>} />
            {data.upcoming.length ? (
              <ul className="divide-y divide-stone-border">
                {data.upcoming.map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="min-w-0 flex-1 truncate">{m.text}</span><span className="text-warm-gray">{fmtDateTime(m.scheduledAt)}, {m.total} recipients</span></li>)}
              </ul>
            ) : <EmptyState bare title="Nothing scheduled" />}
          </Card>
        </div>
      )}
    </Shell>
  );
}
