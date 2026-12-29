// Every app path, unprefixed; links add the `/{-$locale}` prefix. `$name`
// segments are router params (`to={ROUTES.VIDEO} params={{ slug }}`).
export const ROUTES = {
  ABOUT: "/about",
  ADMIN: "/admin",
  ADMIN_FEEDBACK: "/admin/feedback",
  ADMIN_JOBS: "/admin/jobs",
  ADMIN_SPONSORSHIPS: "/admin/sponsorships",
  ADMIN_SUBMISSIONS: "/admin/submissions",
  // A gallery video's "Featured on MotionVideo" badge and its embed code.
  BADGE: "/badge/$slug",
  BLOG: "/blog",
  // A blog topic's page, e.g. `/blog/category/prompting`.
  BLOG_CATEGORY: "/blog/category/$tag",
  // The blog's and changelog's feeds. Unprefixed; the file extension keeps
  // the server from redirecting them to a locale.
  BLOG_ATOM: "/blog/atom.xml",
  BLOG_JSON_FEED: "/blog/feed.json",
  BLOG_RSS: "/blog/rss.xml",
  BLOG_POST: "/blog/$slug",
  CATEGORY: "/category/$category",
  CHANGELOG: "/changelog",
  CHANGELOG_ATOM: "/changelog/atom.xml",
  CHANGELOG_JSON_FEED: "/changelog/feed.json",
  CHANGELOG_RSS: "/changelog/rss.xml",
  CHANGELOG_ENTRY: "/changelog/$slug",
  COLOR: "/color/$color",
  CHECKOUT: "/checkout",
  CONSENT: "/consent",
  CONTACT: "/contact",
  CREATIVES: "/creatives",
  CREATOR: "/creators/$creator",
  CREATORS: "/creators",
  CUSTOMIZE: "/customize",
  CUSTOMIZE_PROMPT: "/customize/$slug",
  DASHBOARD: "/dashboard",
  DASHBOARD_BILLING: "/dashboard/billing",
  DASHBOARD_BOOKMARKS: "/dashboard/bookmarks",
  DASHBOARD_FEATURED: "/dashboard/featured",
  DASHBOARD_JOBS_POST: "/dashboard/jobs/post",
  DASHBOARD_LISTINGS: "/dashboard/listings",
  DASHBOARD_SETTINGS: "/dashboard/settings",
  DASHBOARD_SPONSORSHIPS: "/dashboard/sponsorships",
  DASHBOARD_SPONSORSHIPS_NEW: "/dashboard/sponsorships/new",
  DASHBOARD_SUBMIT: "/dashboard/submit",
  /** The design system: foundations, brand assets, and component registry. */
  DESIGN: "/design",
  DESIGN_BRAND: "/design/brand",
  DESIGN_COMPONENTS: "/design/components",
  /** One registry component's page: `params={{ slug: "button" }}`. */
  DESIGN_COMPONENT: "/design/components/$slug",
  /** Agent-facing design guidance; article Markdown uses /design/<path>.md. */
  DESIGN_MD: "/design.md",
  DOCS: "/docs",
  DOCS_API: "/docs/api",
  /** Any docs page: `params={{ _splat: "mcp" }}`. */
  DOCS_PAGE: "/docs/$",
  DOCS_MCP: "/docs/mcp",
  DOCS_MOVES: "/docs/moves",
  DOCS_PLANS: "/docs/plans",
  DOCS_SKILL: "/docs/skill",
  DOCS_TEMPLATES: "/docs/templates",
  EXTRAS: "/extras",
  HOME: "/",
  JOBS: "/jobs",
  JOBS_TYPE: "/jobs/$type",
  MODEL: "/model/$model",
  MOTIONVIDEO_MCP: "/motionvideo-mcp",
  MOTIONVIDEO_SKILL: "/motionvideo-skill",
  MOVES: "/moves",
  MOVE: "/moves/$family/$slug",
  MOVE_FAMILY: "/moves/$family",
  PRO: "/pro",
  PRIVACY: "/privacy",
  REFUNDS: "/refunds",
  SECURITY: "/security",
  SUBPROCESSORS: "/subprocessors",
  DPA: "/dpa",
  SIGN_IN: "/sign-in",
  // Dev only (vite.config.ts drops it from production builds).
  SHOWCASE: "/showcase",
  LLMS_FULL_TXT: "/llms-full.txt",
  LLMS_TXT: "/llms.txt",
  // The public API's OpenAPI document, at a fixed unprefixed URL.
  OPENAPI_JSON: "/openapi.json",
  PRICING_MD: "/pricing.md",
  SKILL_MD: "/skill.md",
  SKILLS: "/skills",
  SPONSOR: "/sponsor",
  TEMPLATES: "/templates",
  TEMPLATE: "/templates/$templateId",
  TEMPLATE_CUSTOMIZE: "/templates/$templateId/customize",
  TERMS: "/terms",
  TOOLS: "/tools",
  TYPE: "/type/$type",
  VIDEO: "/videos/$slug",
  WELCOME: "/welcome",
} as const;

/**
 * Pages that need an account. Signed out, links to them (and their keyboard
 * shortcuts) open the sign-in dialog instead of leaving the page; visiting
 * one directly still redirects to /sign-in. Signing out on one returns home.
 */
export const ACCOUNT_PAGES: ReadonlySet<string> = new Set([
  ROUTES.DASHBOARD,
  ROUTES.DASHBOARD_BILLING,
  ROUTES.DASHBOARD_BOOKMARKS,
  ROUTES.DASHBOARD_FEATURED,
  ROUTES.DASHBOARD_JOBS_POST,
  ROUTES.DASHBOARD_LISTINGS,
  ROUTES.DASHBOARD_SETTINGS,
  ROUTES.DASHBOARD_SPONSORSHIPS,
  ROUTES.DASHBOARD_SPONSORSHIPS_NEW,
  ROUTES.DASHBOARD_SUBMIT,
]);

// Content pages with no per-request data: rendered to HTML at build time
// (vite.config.ts) and served by the Worker from static assets (src/server.ts).
// Keep in sync with `assets.runWorkerFirst` in cloudflare.config.ts.
// The changelog index is rendered on request for its live sponsor placements.
export const STATIC_PAGES: readonly string[] = [
  ROUTES.ABOUT,
  ROUTES.DESIGN,
  ROUTES.DESIGN_BRAND,
  ROUTES.DESIGN_COMPONENTS,
  ROUTES.CONTACT,
  ROUTES.PRIVACY,
  ROUTES.REFUNDS,
  ROUTES.TERMS,
  ROUTES.SUBPROCESSORS,
  ROUTES.SECURITY,
  ROUTES.DPA,
];

/**
 * Sent with each build-time render of a static page (vite.config.ts). The
 * Worker leaves those renders unmarked (no offer banner, src/server.ts): the
 * mark depends on the visitor and the day, so it's added per request instead.
 */
export const PRERENDER_HEADER = "X-MotionVideo-Prerender";

/**
 * A docs or design article's Markdown (for agents and "Copy as Markdown").
 * /design.md is the design guide; /design/index.md is the overview article.
 * Other paths append .md: /docs/mcp → /docs/mcp.md. Unprefixed; the file
 * extension keeps the server from redirecting it to a locale.
 */
export const docsMarkdownPath = (path: string) =>
  path === ROUTES.DESIGN ? `${path}/index.md` : `${path}.md`;

/**
 * A registry item's JSON for the shadcn CLI (`shadcn build`, registry.json):
 * `npx shadcn add https://motionvideo.xyz/r/button.json`. Unprefixed, a
 * static file.
 */
export const registryItemPath = (name: string) => `/r/${name}.json`;

/** A gallery video's page, e.g. for feeds, JSON-LD and the sitemap. */
export const videoPath = (slug: string) => `/videos/${slug}`;
export const categoryPath = (category: string) => `/category/${category}`;
export const modelPath = (model: string) => `/model/${model}`;
export const typePath = (type: string) => `/type/${type}`;
export const colorPath = (color: string) => `/color/${color}`;
export const creatorPath = (handle: string) => `/creators/${handle}`;
