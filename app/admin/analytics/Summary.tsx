"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Eye, Forward, Heart, Send, TrendingUp, Users } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorState, Skeleton, StatTile } from "@/components/admin/AdminPrimitives";
import { FilterBar, num, pct, signed, useFilters, Val } from "@/components/hub/kit";
import { PortalAreaChart, PortalBarChart } from "@/components/portal/PortalCharts";
import { fmtDateTime, fmtDay } from "@/lib/app-time";
import type { TelegramAnalytics } from "@/lib/telegram/analytics";
import { useApi } from "@/lib/use-api";

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-hairline text-left text-xs text-mute">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`px-4 py-2.5 font-medium ${i ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline [&_td]:px-4 [&_td]:py-3 [&_td:not(:first-child)]:text-right">{children}</tbody>
      </table>
    </div>
  );
}

/** Audience and views over the channels broadcasts reach. Traders, who have no Channels tab, also get the channel list here. */
export function Summary({ trader }: { trader: boolean }) {
  const { filters, set, query } = useFilters();
  const { data, loading, error, reload } = useApi<TelegramAnalytics>(`/api/admin/telegram/analytics?${query}`);
  const icon = (I: typeof Users) => <I strokeWidth={1.5} aria-hidden="true" />;
  const t = data?.totals;
  const followers = data?.series.flatMap((d) => (d.followers === null ? [] : [{ label: fmtDay(d.day), value: d.followers }])) ?? [];
  const views = data?.series.flatMap((d) => (d.views === null ? [] : [{ label: fmtDay(d.day), value: d.views }])) ?? [];

  return (
    <div className="space-y-5">
      <FilterBar options={null} filters={filters} set={set} show={[]} />

      {error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : !data || !t ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : data.channels === 0 ? (
        <Card>
          <EmptyState title="No connected channels yet" description="Numbers appear once partners connect their Telegram channels." icon={<Send className="size-5" strokeWidth={1.5} aria-hidden="true" />} bare />
        </Card>
      ) : (
        // A new period keeps the old numbers, dimmed, until its own arrive.
        <div aria-busy={loading} className={`space-y-5 transition-opacity ${loading ? "pointer-events-none opacity-50" : ""}`}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatTile label="Total audience" value={num(t.followers)} subtext={data.counted < data.channels ? `${data.counted} of ${data.channels} channels counted` : `${data.channels} channels, ${data.partners} partners`} icon={icon(Users)} />
            <StatTile label="Audience growth" value={signed(t.growth)} subtext="In this period" icon={icon(TrendingUp)} />
            <StatTile label="Post views" value={num(t.views)} subtext={t.posts === null ? undefined : `${t.posts.toLocaleString("en-IN")} posts${t.avgViews === null ? "" : `, ${num(t.avgViews)} per post`}`} icon={icon(Eye)} />
            <StatTile label="Reactions" value={num(t.reactions)} icon={icon(Heart)} />
            <StatTile label="Forwards" value={num(t.forwards)} icon={icon(Forward)} />
            <StatTile label="Engagement rate" value={pct(t.engagementRate)} tooltip="Reactions and forwards per view" subtext="Reactions + forwards per view" />
          </div>

          {t.views === null && (
            <p className="rounded-[10px] border border-stone-border bg-stone-canvas p-3 text-sm text-warm-gray">
              View counts are not available yet. They need a Telegram account that is an admin of the channels
              {trader ? "; ask an admin to connect one." : (
                <>
                  . <Link href="/admin/messages?tab=connections" className="font-medium text-blue-signal underline">Connect it under Messages</Link>.
                </>
              )}
            </p>
          )}

          <div className="grid gap-4 *:min-w-0 lg:grid-cols-2">
            <Card className="space-y-3">
              <CardHeader title="Total audience" description="Followers added across all channels, day by day." />
              <PortalAreaChart data={followers} seriesLabel="Followers" emptyTitle="No follower counts yet" />
            </Card>
            <Card className="space-y-3">
              <CardHeader title="Views by post date" description="Views so far of the posts published each day." />
              <PortalBarChart data={views} seriesLabel="Views" emptyTitle="No views yet" emptyDescription="Views appear once Telegram reports them." />
            </Card>
          </div>

          <Card className="overflow-hidden p-0">
            <CardHeader className="px-4 pt-4" title="Recent broadcasts" description={`Sent in this period (latest ${data.broadcasts.length}).`} />
            {data.broadcasts.length === 0 ? (
              <p className="px-4 py-5 text-sm text-mute">Nothing was sent in this period.</p>
            ) : (
              <Table head={["Message", "Channels", "Views", "Avg per channel", "Reactions", "Forwards"]}>
                {data.broadcasts.map((b) => (
                  <tr key={b.id}>
                    <td className="max-w-sm">
                      <p className="line-clamp-2 break-words text-ink">{b.text || "(photo or video)"}</p>
                      <p className="mt-1 text-xs text-mute">{fmtDateTime(b.sentAt)}</p>
                    </td>
                    <td className="tabular-nums">{b.channels}</td>
                    <td><Val v={b.views} /></td>
                    <td><Val v={b.views === null || !b.measured ? null : Math.round(b.views / b.measured)} /></td>
                    <td><Val v={b.reactions} /></td>
                    <td><Val v={b.forwards} /></td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>

          {trader && (
            <Card className="overflow-hidden p-0">
              <CardHeader className="px-4 pt-4" title="Channels" description="Largest audience first." />
              <Table head={["Channel", "Followers", "Growth", "Posts", "Views", "Avg views"]}>
                {data.channelRows.map((c) => (
                  <tr key={c.id}>
                    <td className="max-w-xs">
                      <p className="truncate text-ink">{c.title}</p>
                      <p className="text-xs text-mute">{c.partner}</p>
                    </td>
                    <td><Val v={c.followers} /></td>
                    <td><Val v={c.growth} kind="signed" /></td>
                    <td><Val v={c.posts} /></td>
                    <td><Val v={c.views} /></td>
                    <td><Val v={c.avgViews} /></td>
                  </tr>
                ))}
              </Table>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
