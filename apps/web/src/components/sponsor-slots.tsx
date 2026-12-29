import { useMemo } from "react";
import type { ReactNode } from "react";
import { useIntlayer } from "react-intlayer";

import { LocalizedLink as Link } from "@/components/localized-link";
import {
  PreviewCardTrigger,
  SharedPreviewCard,
  createPreviewCardHandle,
} from "@/components/ui/preview-card";
import { ROUTES } from "@/constants/routes";
import { FOUNDING_SPONSORS, SPONSOR_SLOTS } from "@/constants/sponsors";
import type { FoundingSponsor } from "@/constants/sponsors";
import { useSponsors } from "@/lib/sponsorships";
import { cn } from "@/lib/utils";
import { withUtm } from "@/lib/utm";
import { buttonVariants } from "@/registry/ui/button";

const OPEN_DELAY = 250;
const CLOSE_DELAY = 200;
const slotClass =
  "focus-visible:ring-ring/50 flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] outline-none focus-visible:ring-3";
// Every card is the same width, so moving between slots only morphs height.
const cardClass = "flex w-72 flex-col gap-3 p-3";

/** A sponsor mark on the outline-button chip, at any size. */
const SponsorMark = ({
  sponsor,
  className,
}: {
  sponsor: FoundingSponsor;
  className?: string;
}) => (
  <span
    className={cn(
      "bg-background shadow-outline dark:bg-popover flex shrink-0 items-center justify-center overflow-hidden",
      className
    )}
  >
    <img
      src={sponsor.logo}
      alt=""
      width={32}
      height={32}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={cn(
        "size-full object-contain",
        // Black artwork: as-is on the white chip, inverted for dark.
        sponsor.darkInvert && "dark:invert"
      )}
    />
  </span>
);

/**
 * A wireframe of one placement: a tiny page with the sponsor's spot lit in
 * the brand color.
 */
const PlacementSketch = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <figure className="flex min-w-0 flex-1 flex-col gap-1.5">
    <div className="bg-muted/60 shadow-outline flex aspect-[4/3] flex-col gap-1 overflow-hidden rounded-lg p-1.5">
      {children}
    </div>
    <figcaption className="text-muted-foreground truncate text-[0.625rem]">
      {label}
    </figcaption>
  </figure>
);

const bar = "bg-foreground/10 rounded-full";

const BecomeSponsorCard = ({ demo }: { demo: boolean }) => {
  const content = useIntlayer("site-header").sponsorCard;
  return (
    <div className={cardClass}>
      {/* The three placements a sponsor can buy, each lit in the brand color. */}
      <div className="flex gap-1.5" aria-hidden="true">
        <PlacementSketch label={content.feedCard.value}>
          <span className="grid flex-1 grid-cols-3 gap-0.5">
            {Array.from({ length: 6 }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "rounded-[2px]",
                  index === 1 ? "bg-primary shadow-sm" : "bg-foreground/10"
                )}
              />
            ))}
          </span>
        </PlacementSketch>
        <PlacementSketch label={content.slots.value}>
          <span className={cn(bar, "mt-0.5 h-1.5 w-3/5")} />
          <span className={cn(bar, "h-1 w-4/5")} />
          <span className="mt-auto flex gap-0.5">
            <span className="bg-primary size-2.5 rounded-[2px] shadow-sm" />
            {Array.from({ length: 3 }, (_, index) => (
              <span
                key={index}
                className="border-foreground/20 size-2.5 rounded-[2px] border border-dashed"
              />
            ))}
          </span>
        </PlacementSketch>
        <PlacementSketch label={content.sidebar.value}>
          <span className="flex flex-1 gap-0.5">
            <span className="bg-foreground/10 flex-[3] rounded-[2px]" />
            <span className="flex flex-[2] flex-col gap-0.5">
              <span className={cn(bar, "h-1 w-full")} />
              <span className={cn(bar, "h-1 w-3/4")} />
              <span className="bg-primary h-2 w-full rounded-[2px] shadow-sm" />
              <span className={cn(bar, "h-1 w-2/3")} />
            </span>
          </span>
        </PlacementSketch>
      </div>
      <div className="flex flex-col gap-1 px-0.5">
        <p className="text-sm font-medium">{content.title}</p>
        <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
          {content.body}
        </p>
      </div>
      <Link
        to={ROUTES.SPONSOR}
        data-track="sponsor_slot_open"
        data-track-placement={demo ? "preview" : "slot_card"}
        className={buttonVariants({ size: "sm", className: "self-start" })}
      >
        {content.learnMore}
      </Link>
    </div>
  );
};

const SponsorCard = ({
  sponsor,
  href,
  demo,
}: {
  sponsor: FoundingSponsor;
  href: string;
  demo: boolean;
}) => {
  const content = useIntlayer("site-header");
  return (
    <div className={cardClass}>
      {sponsor.cover ? (
        <img
          src={sponsor.cover}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="shadow-outline aspect-[1.91/1] w-full rounded-lg object-cover"
        />
      ) : (
        <div className="bg-muted/60 shadow-outline flex aspect-[1.91/1] items-center justify-center rounded-lg">
          <SponsorMark sponsor={sponsor} className="size-12 rounded-xl p-2" />
        </div>
      )}
      <div className="flex flex-col gap-1 px-0.5">
        <div className="flex items-center gap-2">
          <SponsorMark sponsor={sponsor} className="size-5 rounded-md p-0.5" />
          <p className="min-w-0 flex-1 truncate text-sm font-medium">
            {sponsor.name}
          </p>
          <span className="text-muted-foreground text-[0.6875rem]">
            {content.sponsored}
          </span>
        </div>
        {sponsor.tagline && (
          <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
            {sponsor.tagline}
          </p>
        )}
      </div>
      <a
        href={href}
        target="_blank"
        rel="sponsored noopener noreferrer"
        data-track="sponsor_click"
        data-track-placement={demo ? "preview" : "slot_card"}
        data-track-name={sponsor.name}
        className={buttonVariants({ size: "sm", className: "self-start" })}
      >
        {content.sponsorCard.visit}
      </a>
    </div>
  );
};

/**
 * The sponsor slots under a page's intro actions: Diamond sponsors first,
 * then every Gold sponsor (up to SPONSOR_SLOTS of each, so at most six).
 * No tier is tied to a category page. Dashed "+" places leading to /sponsor
 * fill the row up to SPONSOR_SLOTS. Silver has no slot (only the card).
 *
 * Hovering a slot opens one shared card under the row: the sponsor's cover
 * and line, or the "Become a sponsor" pitch on an open place. Moving along
 * the row slides that card between slots and morphs its content.
 */
export const SponsorSlots = ({
  demo = false,
}: {
  /**
   * The /sponsor placement preview: while no Diamond or Gold sponsor is
   * live, the founding sponsors fill the slots as examples. Clicks track as
   * "preview".
   */
  demo?: boolean;
}) => {
  const content = useIntlayer("site-header");
  const live = useSponsors();
  // Diamond (up to its seats), then Gold (up to as many).
  const paid = [
    ...live
      .filter((sponsor) => sponsor.tier === "diamond")
      .slice(0, SPONSOR_SLOTS),
    ...live
      .filter((sponsor) => sponsor.tier === "gold")
      .slice(0, SPONSOR_SLOTS),
  ];
  const taken = demo && paid.length === 0 ? FOUNDING_SPONSORS : paid;
  // Always SPONSOR_SLOTS places; more only when more sponsors fill them.
  const open = Math.max(0, SPONSOR_SLOTS - taken.length);
  const card = useMemo(() => createPreviewCardHandle<ReactNode>(), []);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {taken.map((sponsor) => {
        const href = withUtm(sponsor.url, "slots");
        return (
          <PreviewCardTrigger
            key={`${sponsor.name}:${sponsor.url}`}
            delay={OPEN_DELAY}
            closeDelay={CLOSE_DELAY}
            handle={card}
            payload={<SponsorCard sponsor={sponsor} href={href} demo={demo} />}
            href={href}
            target="_blank"
            rel="sponsored noopener"
            data-track="sponsor_click"
            data-track-placement={demo ? "preview" : "slot"}
            data-track-name={sponsor.name}
            aria-label={`${sponsor.name} (${content.sponsored.value})`}
            className={cn(slotClass, "transition-transform hover:scale-105")}
          >
            <SponsorMark
              sponsor={sponsor}
              className="size-full rounded-[10px] p-1"
            />
          </PreviewCardTrigger>
        );
      })}
      {Array.from({ length: open }, (_, index) => (
        <PreviewCardTrigger
          key={`open-${index}`}
          delay={OPEN_DELAY}
          closeDelay={CLOSE_DELAY}
          handle={card}
          payload={<BecomeSponsorCard demo={demo} />}
          render={
            <Link
              to={ROUTES.SPONSOR}
              data-track="sponsor_slot_open"
              aria-label={content.sponsorSlot.value}
            />
          }
          className={`${slotClass} text-muted-foreground hover:text-foreground data-popup-open:text-foreground border border-dashed border-current/40 transition-colors hover:border-current/70 data-popup-open:border-current/70`}
        >
          {/* A thin drawn "+", like an empty app-icon slot. */}
          <span aria-hidden="true" className="relative size-3.5">
            <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current" />
          </span>
        </PreviewCardTrigger>
      ))}
      <SharedPreviewCard handle={card} side="bottom" align="start" />
    </div>
  );
};
