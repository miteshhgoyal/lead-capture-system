"use client";

import { useState } from "react";
import { SmilePlus } from "lucide-react";

const SETS = {
  Work: [
    { id: "insightful", emoji: "💡", label: "Insightful" },
    { id: "helpful", emoji: "👏", label: "Helpful" },
    { id: "clear", emoji: "🎯", label: "Clear" },
    { id: "bookmark", emoji: "🔖", label: "Saved" },
  ],
  Classic: [
    { id: "plus", emoji: "✓", label: "Noted" },
    { id: "star", emoji: "★", label: "Key" },
    { id: "up", emoji: "↑", label: "Upvote" },
    { id: "pin", emoji: "•", label: "Pinned" },
  ],
  Hearts: [
    { id: "warm", emoji: "❤️", label: "Love" },
    { id: "spark", emoji: "✨", label: "Resonates" },
    { id: "raised", emoji: "🙌", label: "Agreed" },
    { id: "note", emoji: "📝", label: "Bookmarked" },
  ],
} as const;

/**
 * Adapted from EmojiReactions: crisp interactive reaction pill under real testimonials.
 * Displays ONLY the visitor's own local reaction state — zero fabricated counts.
 */
export function TestimonialReactions({
  set: reactionSet = "Work",
  pillStyle = "outline",
  className = "",
}: {
  set?: "Work" | "Classic" | "Hearts";
  pillStyle?: "outline" | "soft";
  className?: string;
}) {
  const reactions = SETS[reactionSet] ?? SETS.Work;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setOpen(false);
  };

  return (
    <div className={`relative flex flex-wrap items-center gap-2 ${className}`.trim()}>
      {selected.map((id) => {
        const item = reactions.find((r) => r.id === id);
        if (!item) return null;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed="true"
            onClick={() => toggle(item.id)}
            className={`pro-rxn-pop inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold text-ink transition ${
              pillStyle === "soft"
                ? "border-transparent bg-accent/12 hover:bg-accent/18"
                : "border-accent bg-accent/10 hover:bg-accent/15"
            }`}
          >
            <span aria-hidden="true">{item.emoji}</span>
            <span>{item.label}</span>
          </button>
        );
      })}

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="React to this review"
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium text-mute transition hover:text-ink ${
            pillStyle === "soft" ? "border-transparent bg-bg-alt" : "border-hairline bg-card hover:border-hairline-strong"
          }`}
        >
          <SmilePlus className="size-3.5" aria-hidden="true" />
          <span>{selected.length === 0 ? "React" : "Add"}</span>
        </button>

        {open ? (
          <div
            role="menu"
            className="absolute bottom-full left-0 z-20 mb-2 flex items-center gap-1 rounded-full border border-hairline-strong bg-card p-1.5 shadow-lg"
          >
            {reactions.map((item) => {
              const active = selected.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={active}
                  aria-label={item.label}
                  onClick={() => toggle(item.id)}
                  className={`flex size-9 items-center justify-center rounded-full text-base transition hover:scale-110 ${
                    active ? "bg-accent/15" : "hover:bg-bg-alt"
                  }`}
                >
                  {item.emoji}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
