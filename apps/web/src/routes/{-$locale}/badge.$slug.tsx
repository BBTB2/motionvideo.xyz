import { createFileRoute, notFound } from "@tanstack/react-router";
import { getIntlayer } from "intlayer";
import { useState } from "react";
import type { ReactNode } from "react";
import { useIntlayer } from "react-intlayer";
import { ArrowRightUp } from "reicon-react/icons/ArrowRightUp";

import { CodeBlock } from "@/components/docs/code-block";
import { LocalizedLink as Link } from "@/components/localized-link";
import { PageHeader, PageMain } from "@/components/page";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DEFAULT_LOCALE, isLocale } from "@/constants/locales";
import { ROUTES, videoPath } from "@/constants/routes";
import { SITE_ORIGIN, absoluteUrl } from "@/constants/url";
import catalog from "@/data/motion-catalog.json";
import { BADGE_SIZE, BADGE_THEMES, badgeImagePath } from "@/lib/badge";
import type { BadgeTheme } from "@/lib/badge";
import type { MotionVideo } from "@/lib/motion-catalog";
import { fillTemplate } from "@/lib/motion-video-route";
import { buttonVariants } from "@/registry/ui/button";
import { createMetadata } from "@/seo/metadata";

const ALT = "Featured on MotionVideo";

// The embed codes stay in English: they're code, pasted into other sites.
const embedHtml = (videoUrl: string, imageUrl: string) => `<a
  href="${videoUrl}"
  target="_blank"
  title="${ALT}"
>
  <img
    src="${imageUrl}"
    alt="${ALT}"
    width="${BADGE_SIZE.width}"
    height="${BADGE_SIZE.height}"
    style="width:${BADGE_SIZE.width}px;height:${BADGE_SIZE.height}px"
  />
</a>`;

const agentPrompt = (title: string, videoUrl: string, html: string) =>
  `Add a "${ALT}" badge to my website. My work "${title}" is featured on MotionVideo: ${videoUrl}

1. Put the badge in the site footer, or next to other award or press badges if the site has them. It must show on the home page.
2. Use this HTML exactly as written:

${html}

3. Keep the link as a plain <a href> to ${videoUrl}. Do not change the URL, do not add rel="nofollow", "ugc" or "sponsored", and do not render the link with client-side JavaScript only.
4. Keep the image at ${BADGE_SIZE.width}×${BADGE_SIZE.height} px. Do not stretch or recolor it.
5. In JSX (React, Next.js), convert only the syntax (style object, self-closing <img />). Keep the same href, src, alt, width and height. If the project lints against <img>, keep a plain <img> here anyway: the badge is an external SVG.
6. If a Content Security Policy blocks it, allow img-src ${SITE_ORIGIN}.`;

const Section = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div className="flex flex-col gap-1">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {hint && <p className="text-muted-foreground">{hint}</p>}
    </div>
    {children}
  </section>
);

const BadgePage = () => {
  const { video } = Route.useLoaderData();
  const content = useIntlayer("badge-page");
  const gallery = useIntlayer("motion-gallery");
  const [theme, setTheme] = useState<BadgeTheme>("yellow");
  const videoUrl = absoluteUrl(videoPath(video.slug));
  const imageUrl = absoluteUrl(badgeImagePath(theme));
  const html = embedHtml(videoUrl, imageUrl);
  return (
    <>
      <SiteHeader />
      <PageMain layout="document" width="narrow">
        <PageHeader
          title={fillTemplate(content.title.value, { title: video.title })}
          intro={content.intro}
          actions={
            <Link
              to={ROUTES.VIDEO}
              params={{ slug: video.slug }}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {content.viewVideo}
              <ArrowRightUp aria-hidden="true" />
            </Link>
          }
        />
        <Section title={content.style.value}>
          <Tabs
            value={theme}
            onValueChange={(value) =>
              setTheme(BADGE_THEMES.find((id) => id === value) ?? "yellow")
            }
            className="gap-3"
          >
            <TabsList>
              {BADGE_THEMES.map((id) => (
                <TabsTrigger key={id} value={id} className="px-3">
                  {content.themes[id]}
                </TabsTrigger>
              ))}
            </TabsList>
            {BADGE_THEMES.map((id) => (
              <TabsContent
                key={id}
                value={id}
                className="bg-muted/50 shadow-outline flex min-h-40 items-center justify-center rounded-xl bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[12px_12px] p-8"
              >
                <a href={videoUrl} target="_blank" rel="noreferrer">
                  <img
                    src={badgeImagePath(id)}
                    alt={gallery.featuredBadge.value}
                    width={BADGE_SIZE.width}
                    height={BADGE_SIZE.height}
                  />
                </a>
              </TabsContent>
            ))}
          </Tabs>
        </Section>
        <Section title="HTML" hint={content.html.value}>
          <CodeBlock title="HTML">{html}</CodeBlock>
        </Section>
        <Section title="Markdown" hint={content.markdown.value}>
          <CodeBlock title="Markdown">
            {`[![${ALT}](${imageUrl})](${videoUrl})`}
          </CodeBlock>
        </Section>
        <Section title={content.agent.value} hint={content.agentHint.value}>
          <CodeBlock title="Prompt" className="whitespace-pre-wrap">
            {agentPrompt(video.title, videoUrl, html)}
          </CodeBlock>
        </Section>
      </PageMain>
      <SiteFooter />
    </>
  );
};

const videos: MotionVideo[] = catalog.videos;

export const Route = createFileRoute("/{-$locale}/badge/$slug")({
  component: BadgePage,
  loader: ({ params }) => {
    const video = videos.find((entry) => entry.slug === params.slug);
    if (!video) {
      throw notFound();
    }
    return { video };
  },
  // One per video, all alike apart from the title: useful to the creator,
  // not to search.
  staticData: { noIndex: true },
  head: ({ loaderData, params }) => {
    const copy = getIntlayer(
      "badge-page",
      isLocale(params.locale) ? params.locale : DEFAULT_LOCALE
    );
    const title = loaderData?.video.title ?? "";
    return createMetadata({
      title: fillTemplate(copy.metaTitle, { title }),
      description: fillTemplate(copy.metaDescription, { title }),
    });
  },
});
