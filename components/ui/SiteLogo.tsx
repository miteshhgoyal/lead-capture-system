/** The site logo from /public: logo-light.png on the light theme, logo-dark.png on the dark theme. */
export const SITE_LOGO_LIGHT = "/logo-light.png";
export const SITE_LOGO_DARK = "/logo-dark.png";

export function SiteLogo({
  className = "h-9",
  alt = "Free Course Link",
  forceLight = false,
  forceDark = false,
}: {
  className?: string;
  alt?: string;
  forceLight?: boolean;
  /** Always the logo made for dark backgrounds (e.g. the navy portal sidebar). */
  forceDark?: boolean;
}) {
  if (forceDark) {
    return <img src={SITE_LOGO_DARK} alt={alt} className={`${className} w-auto object-contain`} />;
  }
  if (forceLight) {
    return <img src={SITE_LOGO_LIGHT} alt={alt} className={`${className} w-auto object-contain`} />;
  }
  return (
    <>
      <img src={SITE_LOGO_LIGHT} alt={alt} className={`${className} w-auto object-contain dark:hidden`} />
      <img src={SITE_LOGO_DARK} alt="" aria-hidden="true" className={`${className} hidden w-auto object-contain dark:block`} />
    </>
  );
}

/** Compact square mark used when the portal sidebar collapses to an icon rail. */
export function SiteLogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-signal text-[11px] font-medium tracking-tight text-pure-white ${className}`}
      aria-hidden="true"
    >
      FCL
    </span>
  );
}
