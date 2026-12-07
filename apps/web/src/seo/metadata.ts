import { ASSETS, SOCIAL_HANDLE } from "@/constants/links";
import { SITE } from "@/constants/site";
import { absoluteUrl } from "@/constants/url";

// Static 1200×630 share image (public/og.jpg): the logomark and name over a
// collage of catalog posters, used for every page.
const OG_IMAGE = {
  alt: `${SITE.NAME}: ${SITE.TAGLINE}`,
  height: "630",
  url: absoluteUrl("/og.jpg"),
  width: "1200",
} as const;

// Its moving twin (ASSETS.VIDEO_OG on R2, rendered by `pnpm og:render` in
// apps/videos): the same centre with the posters revolving around it, a
// 12-second silent loop. Platforms that play og:video (Facebook, LinkedIn,
// Discord, Slack, iMessage…) show it; the rest keep the image.
const OG_VIDEO = {
  height: "630",
  type: "video/mp4",
  url: ASSETS.VIDEO_OG,
  width: "1200",
} as const;

interface CreateMetadataOptions {
  /** Page title; the site name is appended. Omit on the home page. */
  title?: string;
  description?: string;
}

// Per-route head tags, returned from a route's `head()`. Tags here override
// the defaults from `baseMetadata` (TanStack dedupes by name/property). Pass
// strings already translated for the page's locale.
export const createMetadata = ({
  title,
  description = SITE.DESCRIPTION.SHORT,
}: CreateMetadataOptions = {}) => {
  const fullTitle = title
    ? `${title} | ${SITE.NAME}`
    : `${SITE.NAME}: ${SITE.TAGLINE}`;

  // Canonical, hreflang, og:locale, og:url and robots are set on the locale
  // layout (src/routes/{-$locale}/route.tsx), where the current pathname, prefix
  // and the routes' `staticData.noIndex` are known for every page.
  return {
    meta: [
      { title: fullTitle },
      { content: description, name: "description" },
      { content: fullTitle, property: "og:title" },
      { content: description, property: "og:description" },
      { content: fullTitle, name: "twitter:title" },
      { content: description, name: "twitter:description" },
    ],
  };
};

// Site-wide head tags, set once on the root route.
export const baseMetadata = {
  links: [
    { href: "/favicon.ico", rel: "icon", sizes: "48x48" },
    { href: "/favicon.svg", rel: "icon", type: "image/svg+xml" },
    {
      href: "/apple-touch-icon.png",
      rel: "apple-touch-icon",
      sizes: "180x180",
    },
    { href: "/manifest.json", rel: "manifest" },
  ],
  meta: [
    { charSet: "utf-8" },
    { content: "width=device-width, initial-scale=1", name: "viewport" },
    { content: "light dark", name: "color-scheme" },
    { content: SITE.NAME, name: "application-name" },
    { content: SITE.AUTHOR.NAME, name: "author" },
    { content: SITE.KEYWORDS.join(", "), name: "keywords" },
    { name: "jam-challenge", content: "jam-cc948f646e" },
    { content: SITE.NAME, property: "og:site_name" },
    { content: "website", property: "og:type" },
    { content: OG_IMAGE.url, property: "og:image" },
    { content: OG_IMAGE.alt, property: "og:image:alt" },
    { content: OG_IMAGE.width, property: "og:image:width" },
    { content: OG_IMAGE.height, property: "og:image:height" },
    { content: OG_VIDEO.url, property: "og:video" },
    { content: OG_VIDEO.url, property: "og:video:secure_url" },
    { content: OG_VIDEO.type, property: "og:video:type" },
    { content: OG_VIDEO.width, property: "og:video:width" },
    { content: OG_VIDEO.height, property: "og:video:height" },
    { content: "summary_large_image", name: "twitter:card" },
    { content: `@${SOCIAL_HANDLE}`, name: "twitter:site" },
    { content: SITE.AUTHOR.TWITTER, name: "twitter:creator" },
    { content: OG_IMAGE.url, name: "twitter:image" },
    { content: OG_IMAGE.alt, name: "twitter:image:alt" },
  ],
};
