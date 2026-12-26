"use client";

import { Button } from "@/components/admin/AdminPrimitives";
import { BROKER_TEMPLATES, insertLink } from "@/lib/telegram/promo";

export interface BrokerReach {
  channels: number;
  /** Channels that get the partner's own link or referral code. */
  own: number;
  /** Channels that get the team's link. */
  ours: number;
  /** Channels with no link at all: left out. */
  none: number;
  sample: { partner: string; link: string } | null;
}

/** Shown under the message box in "Promote Broker" mode: starting templates, link summary and a preview. */
export function BrokerPromoPanel({ text, onPick, onCancel, reach }: { text: string; onPick: (text: string) => void; onCancel: () => void; reach: BrokerReach | null }) {
  const sample = reach?.sample ?? { partner: "Partner name", link: "(partner's Bynix link)" };
  const preview = insertLink(text, sample.link)
    .replace(/\{\{?\s*(?:partner_name|name)\s*\}?\}/gi, sample.partner)
    .replace(/\{\{?\s*(?:page_link|link|telegram)\s*\}?\}/gi, "(partner's page link)");

  return (
    <div className="space-y-3 rounded-[10px] border border-stone-border bg-stone-canvas p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink-black">Broker promo</p>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel promo
        </Button>
      </div>
      <p className="text-xs text-warm-gray">
        Edit the message above as you like. <code className="font-mono">{"{broker_link}"}</code> becomes each channel&apos;s Bynix
        link, and the AI words the message differently for every channel.
      </p>
      <div className="flex flex-wrap gap-2" aria-label="Starting templates">
        {BROKER_TEMPLATES.map((t) => (
          <Button key={t.id} type="button" variant={text === t.text ? "primary" : "secondary"} size="sm" onClick={() => onPick(t.text)}>
            {t.label}
          </Button>
        ))}
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-ink-black">Preview before the AI rewrite</p>
        <div className="max-w-md whitespace-pre-wrap break-words rounded-2xl rounded-bl-md border border-hairline bg-card p-3.5 text-sm text-ink">
          {preview}
        </div>
      </div>

      {reach && reach.channels > 0 && (
        <p className={`text-xs ${reach.none === reach.channels ? "font-medium text-down" : "text-warm-gray"}`} role="status">
          {reach.none === reach.channels
            ? "No Bynix link is set yet. An admin can add it in Settings → Bynix Club sign-up link."
            : `${reach.own} ${reach.own === 1 ? "channel gets" : "channels get"} the partner's own link or code, ${reach.ours} the team link${
                reach.none ? `, ${reach.none} without any link ${reach.none === 1 ? "is" : "are"} left out` : ""
              }.`}
        </p>
      )}
    </div>
  );
}
