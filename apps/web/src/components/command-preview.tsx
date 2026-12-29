import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";

import type { MotionVideo } from "@/lib/motion-catalog";

export type CommandPreviewVideo = Pick<
  MotionVideo,
  "slug" | "poster" | "preview" | "width" | "height"
>;

// The card's longest side, the gap between it and the pointer, and the
// smallest distance it keeps from the viewport's edges.
const MAX_WIDTH = 280;
const MAX_HEIGHT = 220;
const GAP = 14;
const EDGE = 8;

// Follows the pointer with a little lag, settling without overshoot.
const FOLLOW = { stiffness: 420, damping: 40, mass: 0.6 };
const RESIZE = {
  type: "spring",
  stiffness: 420,
  damping: 38,
  mass: 0.6,
} as const;

const sizeOf = ({ width, height }: CommandPreviewVideo) => {
  const scale = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
};

/**
 * A floating preview of the palette entry under the pointer: its video,
 * above and to the right of the pointer (to the left near the viewport's
 * right edge), trailing it as it moves. Entries opt in with
 * `data-preview="<id>"`; `resolve` maps that id to a video. Mouse only:
 * keyboard and touch users get the list as it is. Reduced motion shows the
 * poster, placed without trailing.
 */
export const CommandPreview = ({
  listRef,
  resolve,
}: {
  /** The scrolling list holding the entries. */
  listRef: RefObject<HTMLElement | null>;
  resolve: (id: string) => CommandPreviewVideo | undefined;
}) => {
  const reduceMotion = useReducedMotion() ?? false;
  const [shown, setShown] = useState<CommandPreviewVideo>();
  // The last shown video, kept while the card fades out.
  const [media, setMedia] = useState<CommandPreviewVideo>();
  const x = useSpring(0, FOLLOW);
  const y = useSpring(0, FOLLOW);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const visible = useRef(false);
  const resolveEntry = useEffectEvent(resolve);

  useEffect(() => {
    const list = listRef.current;
    if (!list || !matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }
    const update = (target: Element | null) => {
      const id =
        target?.closest<HTMLElement>("[data-preview]")?.dataset.preview ?? "";
      const next = list.contains(target) ? resolveEntry(id) : undefined;
      setShown(next);
      if (!next || !pointer.current) {
        visible.current = false;
        return;
      }
      setMedia(next);
      const size = sizeOf(next);
      let left = pointer.current.x + GAP;
      if (left + size.width > innerWidth - EDGE) {
        left = pointer.current.x - GAP - size.width;
      }
      const top = Math.min(
        Math.max(pointer.current.y - GAP - size.height, EDGE),
        innerHeight - size.height - EDGE
      );
      // Appearing: start where it belongs rather than flying in.
      if (!visible.current || reduceMotion) {
        x.jump(left);
        y.jump(top);
      } else {
        x.set(left);
        y.set(top);
      }
      visible.current = true;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        return;
      }
      pointer.current = { x: event.clientX, y: event.clientY };
      update(event.target instanceof Element ? event.target : null);
    };
    const onLeave = () => {
      pointer.current = null;
      update(null);
    };
    // Scrolling, or a query that changes the entries, puts another entry
    // under a still pointer.
    const recheck = () => {
      if (pointer.current) {
        update(document.elementFromPoint(pointer.current.x, pointer.current.y));
      }
    };
    const entries = new MutationObserver(recheck);
    entries.observe(list, { childList: true, subtree: true });
    list.addEventListener("pointermove", onMove);
    list.addEventListener("pointerleave", onLeave);
    list.addEventListener("scroll", recheck, { passive: true });
    return () => {
      entries.disconnect();
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerleave", onLeave);
      list.removeEventListener("scroll", recheck);
    };
  }, [listRef, reduceMotion, x, y]);

  if (!media) {
    return null;
  }
  const size = sizeOf(media);
  return createPortal(
    <motion.div
      aria-hidden="true"
      className="bg-muted shadow-popover pointer-events-none fixed top-0 left-0 z-60 overflow-hidden rounded-xl"
      // Grows out of the corner nearest the pointer.
      style={{ x, y, originX: 0, originY: 1 }}
      initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.92, ...size }}
      animate={{
        opacity: shown ? 1 : 0,
        scale: shown || reduceMotion ? 1 : 0.92,
        ...size,
      }}
      transition={{
        opacity: { duration: reduceMotion ? 0 : 0.16, ease: "easeOut" },
        scale: reduceMotion ? { duration: 0 } : RESIZE,
        width: reduceMotion ? { duration: 0 } : RESIZE,
        height: reduceMotion ? { duration: 0 } : RESIZE,
      }}
      onAnimationComplete={() => {
        // Faded out: stop the clip.
        if (!visible.current) {
          setMedia(undefined);
        }
      }}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={media.slug}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
        >
          {reduceMotion ? (
            <img
              src={media.poster}
              alt=""
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            // Decorative and muted; the entry itself is the accessible name.
            // oxlint-disable-next-line jsx-a11y/media-has-caption
            <video
              src={media.preview}
              poster={media.poster}
              autoPlay
              muted
              loop
              playsInline
              disablePictureInPicture
              className="size-full object-cover"
            />
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>,
    document.body
  );
};
