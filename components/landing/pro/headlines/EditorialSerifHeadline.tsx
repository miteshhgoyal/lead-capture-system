/**
 * Editorial typographic headline: quiet serif/display hierarchy with an accent rule,
 * zero kinetic distraction.
 */
export function EditorialSerifHeadline({
  text,
  eyebrow,
  className = "",
}: {
  text: string;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {eyebrow ? (
        <div className="mb-3 flex items-center gap-3">
          <span className="h-px w-8 bg-accent" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--accent-text, var(--accent))" }}>
            {eyebrow}
          </span>
        </div>
      ) : null}
      <h1 className="rt-h text-3xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
        {text}
      </h1>
    </div>
  );
}
