/** How a partner's uploaded image is shown: as it is, or as a profile picture (always a 1:1 circle). */
export const LOGO_STYLES = ["logo", "profile"] as const;
export type LogoStyle = (typeof LOGO_STYLES)[number];

/** Classes for the image itself; the caller sets the size. `!` wins over a corner radius passed by a layout. */
export const PROFILE_IMAGE = "aspect-square shrink-0 rounded-full! object-cover";
