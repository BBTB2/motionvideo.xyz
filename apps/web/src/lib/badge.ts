// The "Featured on MotionVideo" badge creators embed on their own sites.
// The SVGs in public/badges are outlined (no web fonts), so they render the
// same inside any page's <img>.

export const BADGE_THEMES = ["yellow", "light", "dark"] as const;
export type BadgeTheme = (typeof BADGE_THEMES)[number];

/** Every theme's SVG has this size; embeds pin it so the badge never stretches. */
export const BADGE_SIZE = { width: 198, height: 54 } as const;

/** A theme's SVG, unprefixed: a static file. */
export const badgeImagePath = (theme: BadgeTheme) => `/badges/${theme}.svg`;
