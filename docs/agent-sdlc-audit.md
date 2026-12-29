# Agent SDLC audit

How to make this repository a place where coding agents can ship reliably without a human babysitting each attempt. Recurring guidance should be pushed as high as possible:

1. Codebase architecture and APIs
2. Static analysis, types, lints, CI gates
3. Agent rules and skills (prose)
4. Human review comments

Audited on 2026-12-15 against `main` at `78c931d`. Counts and paths below are from that snapshot.

## Baseline

- pnpm monorepo: `apps/web` (TanStack Start on Cloudflare Workers with D1, R2 and Durable Objects, ~305 TS files) and `apps/videos` (Remotion). 256 commits; 43 subjects start with fix or revert.
- CI (`.github/workflows/ci.yml`): `pnpm check` (Ultracite: oxlint + oxfmt), `pnpm typecheck`, `pnpm build`, and a guard against committed Pro content.
- Tests: none. No test runner. `CONTRIBUTING.md`: "There is no automated test suite yet."
- Agent setup: no `AGENTS.md`, `CLAUDE.md` or `.cursor/rules`. Agents get:
  - `CONTRIBUTING.md`
  - post-edit hooks in `.claude/settings.json` and `.cursor/hooks.json` that run `pnpm run fix --hook`
  - one third-party skill, `cinematic-shot` (`.agents/skills/`, symlinked from `.claude/skills/`)
- What's already good: code comments explain why, e.g. the delivery-order notes in `apps/web/src/routes/api/webhook/dodo.ts` and the D1 notes in `apps/web/src/server/plans.ts`. Only 67 suppressions in total, and many give a reason.

## 1. Codebase as memory

### Patterns agents are likely to copy

| Pattern | Evidence | Why it spreads |
| --- | --- | --- |
| Lists kept in sync by hand | `RUN_WORKER_FIRST` in `apps/web/cloudflare.config.ts` repeats `STATIC_PAGES` (`apps/web/src/constants/routes.ts`) and the 8 non-English locales from `apps/web/intlayer.config.ts`. It still lists `/brand`, which is now a 301 redirect (`routes/{-$locale}/brand.tsx`). Similar "Keep in sync" notes: `scripts/setup-dodo.mjs` (`SPONSOR_PRICE_USD`), `scripts/setup-resend.mjs` (`proLaunchSubject`), `_pages/subprocessors.tsx`. Catalog data copied by hand: `sign-in-fan.tsx`, `sponsor-placements.tsx`. | `vite.config.ts` already imports `STATIC_PAGES` from `src/`, so the list could be derived. Agents learn to edit two places instead. |
| Raw catalog JSON imports | `@/data/motion-catalog.json` (2.4 MB, 1,061 videos) is imported directly in 7 modules, each repeating `const videos: MotionVideo[] = catalog.videos`. `model`, `effort` and `iterations` are typed `string`, with only a JSDoc note ("One of MOTION_MODELS") in `lib/motion-catalog.ts`. | Rules that should be types live in comments. A local build from Nov 18 had a 1.18 MB client chunk `motion-catalog-*.js`, and the catalog has grown since. All current values are valid and no slugs repeat, but only because the import scripts are careful. |
| Unchecked `as` casts at I/O boundaries | `live-presence.tsx` (`JSON.parse(...) as PresenceServerMessage`), `consent.tsx` (2), `image-upload.tsx`, `server/audience.ts`, `server/visitor-pricing.ts`. | 14 server modules already use zod, so there are two conventions. The WebSocket protocol cast is the risky one. |
| Repeated suppressions | 12× `no-await-in-loop` in `scripts/*.mjs`; 6× `media-has-caption` (motion-video, sign-in-feed, similar-videos, demo-frame, command-preview); 4× `shadcn/no-restyle` (`pro.tsx`, `sponsor.tsx`, `motionvideo-mcp.tsx`, `motionvideo-skill.tsx`); ~10× `no-array-index-key`. | Each cluster points to a missing helper: a sequential-loop helper, a `<SilentVideo>` primitive, a Button variant. |
| Hook and CI use different linter versions | `lefthook.yml` runs `pnpm dlx ultracite fix`, which fetches the latest release. CI runs the pinned `ultracite` 7.12.1 through `pnpm check`. | Pre-commit and CI can disagree. |

### Fix commits traced to their source

- `d49f384` "build Better Auth inside requests, not at module scope": I/O at module scope in a Worker made every session read return 500. Nothing prevents a repeat. Proposed: an ast-grep CI rule banning module-level `drizzle(`, `betterAuth(`, `getDodo(` and `env.*` in `src/server/**` and `src/routes/**`. No current violations.
- `2fe02da`, `8e54765`, and the CONTRIBUTING rule to keep D1 routes out of `STATIC_PAGES`/`runWorkerFirst`: prerender and routing mistakes rooted in the hand-maintained route lists.
- `e6e3c5f` (parity discount read against the wrong base price) and `0c6e99e` (discount codes at checkout): pricing logic in `lib/offers.ts` and `server/visitor-pricing.ts` is pure code with no tests.
- `9655183` and `f8c164c`: two rounds of presence fixes (cursor replay, dead sockets, premature socket close). Protocol logic with no tests (see §3).
- `a641e4d`, `7c4dcc6`, `e280765`, `60718e0`: CI and config churn from the cf migration. Stale leftovers are in §4.

### Foundational cleanups

1. Derive hand-maintained lists: `RUN_WORKER_FIRST` from `STATIC_PAGES × LOCALES`; setup-script constants from their source modules.
2. One typed catalog module: validate the JSON with zod using the `MOTION_MODELS` / `EFFORTS` / `ITERATIONS` enums, allow the raw JSON import only there (`no-restricted-imports`), run `catalog:check` and the existing `moves:check` in CI, and add a client bundle size budget to the build job.
3. zod at every I/O boundary: ast-grep rule banning `JSON.parse(..) as` and `.json()) as`; fix the 6 existing sites.
4. Remove the suppression clusters: `mapSequential()` for scripts, a `<SilentVideo>` primitive, a Button variant for the 4 restyles.
5. Version and rule fixes: lefthook switches to `pnpm exec`; the module-scope I/O ban goes into CI.

## 2. Hands and eyes (verification agents can run)

### Where agents are blind today

- Billing: nothing exercises webhook sync locally; each sync re-reads from the Dodo API.
- UI: no browser driver for the web app. Playwright is already a dependency, but only in `apps/videos` (`scripts/capture-film.mjs`).
- Dev server cold start: `predev` pulls the licensed font and the private Pro content. Outside agents need `PRO_CONTENT_SAMPLES=1` and may hit the font download (not yet verified).

### Proposed path for the gallery (highest UI churn)

Busiest UI files: `command-menu.tsx` (16 commits), `site-header.tsx` (14), `motion-video.tsx` (13), `constants/routes.ts` (14). The dev-only `/film` page and its `window.__film` driver already show the pattern: fixed fixture plus programmatic driver.

```text
pnpm see <feature> [--as anon|pro|business|admin] [--viewport desktop|mobile] [--video]
```

1. Starts `cf dev` with `PRO_CONTENT_SAMPLES=1` if not running, then runs `db:migrate:local`.
2. Seeds a user plus `plan_subscription` rows for `--as`, the same rows `isLive()` reads.
3. Looks up `<feature>` in `apps/web/verify/features.ts`: route, setup action, ready selector, entry files. This doubles as the feature map agents read.
4. Opens the page in Playwright and writes `.verify/<ts>/{shot.png, video.webm, console.json, network.json, summary.json}`.
5. Exits non-zero on console errors, 4xx/5xx document or fetch responses, or a missing ready selector.

First entries: `search` (command menu), `video-overlay`, `model-page`, `pro-pricing`, `dashboard-plan`, `presence`. Cold-start test: a fresh clone and worktree run `pnpm see search --as pro`, and the screenshot must show Pro-only content.

### What counts as proof

| Area | Evidence |
| --- | --- |
| UI and layout | Before/after screenshots at desktop and mobile widths from `pnpm see`, a short video for interactions, a clean console |
| Bundle size and performance | Client chunk sizes against a budget file in the build job |
| Billing and entitlements | Replayed webhook fixtures against a fake Dodo client, then a diff of database rows (§3) |
| Catalog pipeline | `catalog:check` passing, plus golden input/output fixtures for the import, duplicate-finder and color scripts |
| SEO, feeds, `llms.txt` | Snapshots of `sitemap.xml`, `llms.txt` and feeds |
| After deploy | Workers logs queried for `"duplicates"` / `"sync failed"`. The duplicate-checkout case in `server/sponsorships.ts` only calls `console.error` for a manual refund; nobody is alerted. |

## 3. Formal and property-testing targets

Skip dashboard CRUD, feeds, docs and blog pages, and visual components: lints plus `pnpm see` are cheaper there.

### Candidate 1: Dodo webhooks → entitlements

Files: `server/plans.ts`, `server/sponsorships.ts`, `server/jobs.ts`, `routes/api/webhook/dodo.ts`.

- Claim in the comments: "duplicate or out-of-order deliveries converge on Dodo's current state."
- Possible gap: that holds only if deliveries are processed one at a time. Each sync reads the API and then writes with no version check. If two deliveries for the same subscription run concurrently in separate isolates, the older read can be written last and the row stays stale until the next event. This depends on Dodo actually delivering concurrently (unconfirmed). Sponsorship `review` is also path-dependent: the draft→pending and tier-change transitions read the previous row.
- Layer 1: property-based tests with fast-check. A fake Dodo produces state histories; deliveries are duplicated, reordered, or dropped and retried; `fc.scheduler` interleaves concurrent ones. Invariants:
  - After settling, `plan_subscription` equals one sync of Dodo's final state.
  - `isLive` never grants access after a full refund.
  - A sponsor placement is never live unless `review` is approved and `status` is active.
  - Duplicate checkouts are always detected.
- Layer 2, only if Layer 1 finds an interleaving bug: a small TLA+ or P model of read-then-write sync to choose the fix (compare-and-set on `updatedAt`, or a per-subscription Durable Object queue).
- Visual: a mermaid statechart of sponsorship `status × review` (unpaid → active/on_hold → cancelled; draft → pending → approved/rejected), generated from the same transition table the tests use.

### Candidate 2: presence Durable Object protocol

Files: `server/presence.ts`, `components/live-presence.tsx`, `lib/presence.ts`.

- Layer 1: model-based testing with `fc.commands` (join, page report, move, hide, ping, silence past `SILENT_LIMIT`, hibernate/wake, close) against the DO class with fake WebSockets. Invariants:
  - The online count equals the number of live sockets.
  - Each tab sees exactly the other live cursors on its own path.
  - `gone` is sent exactly once per dropped visitor.
  - No more than `MAX_SOCKETS` sockets are open.
- Visual: a client connection statechart (connecting → open → stale-no-pong → reconnecting; visible/hidden) next to a two-tab `pnpm see presence --video` recording.

Second tier: plain property tests over time windows for `lib/offers.ts` and parity pricing (the `e6e3c5f` bug class).

## 4. Agent rules and skills

### Stale or contradictory

- `CONTRIBUTING.md` lists `apps/web/worker-configuration.d.ts` as "Wrangler types, regenerated by `pnpm typecheck`". The file is untracked, was generated by Wrangler in September, and is excluded in `apps/web/tsconfig.json`. `cf` now writes `.cloudflare/types`, which CONTRIBUTING also says elsewhere.
- `.github/workflows/ci.yml` comment says "`wrangler types` discovers secret names". This predates the cf migration (`fdd1de5`).
- CONTRIBUTING says the pre-commit hook "runs `pnpm fix` on staged files". It runs an unpinned `pnpm dlx ultracite fix`.
- `docs/api-migration.md` says its own snippets are historical (`wrangler.jsonc` no longer exists).

### Prose that should become checks

| Current prose | Move it to |
| --- | --- |
| "Keep routes that load live D1 data out of `STATIC_PAGES`/`runWorkerFirst`" | Derived lists, plus a build step that fails when a prerendered route touches `env.DB` |
| "Never commit to `src/server/data/`" | Already a CI check; remove the duplicate prose |
| Generated files list ("change their source") | A CI check that regenerates `schema.ts`, `routeTree.gen.ts` and `public/r` and fails on any diff |
| "Run `moves:check` after editing either" (inside the script) | Run it in CI |

Prose that should stay: DCO sign-off, issue-first PRs, the Pro-content privacy model, preview database migration.

### Ablation candidates

1. Feature descriptions in CONTRIBUTING's changelog section (blog sharing via LinkedIn/X, the article shell, ghost-button back links). They describe the product, not how to contribute.
2. The post-edit `pnpm run fix --hook` in `.claude` and `.cursor`, which costs wall time on every edit.
3. The `cinematic-shot` skill loaded into every session, though it only matters for `apps/videos`.

Protocol: six tasks replayed from history: `2fe02da` (offer mark on prerendered pages), `d49f384` (module-scope auth), a 20-video catalog import, a changelog entry, a new static legal page, and the `a641e4d` CI fix. Run each 3 times with and 3 times without each rule, in fresh worktrees. Score on CI green, a hidden check taken from the original fix, diff size, wall time and tokens. Delete the rule unless it measurably improves the hidden-check or CI-green rate.

## 5. Feedback loop: autonomous catalog-ingestion lane

The catalog is a bounded, high-volume, low-risk lane: PRs #40 and #42 added 416 GPT-6.3 Astra videos through `catalog:*` scripts.

```mermaid
flowchart LR
  A[catalog:discover / import] --> B[catalog:check<br/>zod, enums, dup slugs,<br/>R2 asset HEAD, dims]
  B --> C[pnpm see model-page<br/>+ search screenshots]
  C --> D[PR: data + changelog only<br/>CODEOWNERS path-scoped]
  D -->|CI green + evidence attached| E[auto-merge]
  E --> F[post-deploy: sitemap has slugs,<br/>assets 200, no new log errors]
  F -->|failure| G[classify: bad example /<br/>missing check / harness gap]
  G --> H[land a mechanical fix:<br/>delete pattern, add lint/check,<br/>extend features map]
  H --> A
```

- Scope: the lane may only touch `apps/web/src/data/*.json`, `apps/web/content/changelog/*.mdx` and R2 assets. Any other path takes the PR out of the lane and back to human review.
- Meta-loop: every agent failure tagged `agent-failure` closes with a mechanical artifact (a deleted bad example, a new lint or CI check, a new `features.ts` entry, or a regression property), never with only a new prose rule.

## Shortlist, ordered by leverage vs. effort

| # | Task | Evidence to produce first | Effort |
| --- | --- | --- | --- |
| 1 | Derive `RUN_WORKER_FIRST` from `STATIC_PAGES × LOCALES`; drop the stale `/brand` entry and the CONTRIBUTING D1/static prose; switch lefthook to `pnpm exec`; fix stale wrangler references | A script printing the derived list next to the current one (only `/brand` should differ), then `pnpm build` green | S |
| 2 | ast-grep CI rules: no module-scope I/O, no `JSON.parse/.json() as`; fix the 6 cast sites with zod | Rules fail on a planted violation and pass on the tree; `check` and `typecheck` green | S–M |
| 3 | One typed catalog module, `catalog:check` + `moves:check` in CI, client bundle budget | `catalog:check` output, zero no-restricted-imports violations, chunk sizes before and after | M |
| 4 | `pnpm see` + `verify/features.ts` (Playwright), tested from a fresh clone | `.verify/<ts>/` artifacts for `search --as pro` from a fresh worktree | M |
| 5 | Vitest + fast-check: webhook convergence and interleaving properties against a fake Dodo, plus a generated sponsorship statechart | A failing interleaving test (if the race is real) or a passing property run, plus the rendered statechart | M–L |
