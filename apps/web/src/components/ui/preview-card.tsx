import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Same travel curve as the shared tooltip, a touch longer for a bigger card.
const TRAVEL = "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]";

const PreviewCardTrigger = <Payload,>({
  ...props
}: PreviewCardPrimitive.Trigger.Props<Payload>) => (
  <PreviewCardPrimitive.Trigger data-slot="preview-card-trigger" {...props} />
);

const createPreviewCardHandle = PreviewCardPrimitive.createHandle;

type PreviewCardHandle<Payload> = PreviewCardPrimitive.Handle<Payload>;

/**
 * One hover card shared by several detached triggers (`handle` + `payload`
 * on each trigger). Moving between triggers slides the card to the new one,
 * resizes it and crossfades the content in the direction of travel, instead
 * of closing and reopening. The card stays open while the pointer is on it,
 * so its links are reachable.
 */
const SharedPreviewCard = ({
  handle,
  side = "bottom",
  sideOffset = 8,
  align = "center",
  className,
}: {
  handle: PreviewCardHandle<ReactNode>;
  side?: PreviewCardPrimitive.Positioner.Props["side"];
  sideOffset?: number;
  align?: PreviewCardPrimitive.Positioner.Props["align"];
  className?: string;
}) => (
  <PreviewCardPrimitive.Root handle={handle}>
    {({ payload }) => (
      <PreviewCardPrimitive.Portal>
        <PreviewCardPrimitive.Positioner
          side={side}
          sideOffset={sideOffset}
          align={align}
          collisionPadding={8}
          className={cn(
            "isolate z-[110] h-[var(--positioner-height)] w-[var(--positioner-width)] max-w-[var(--available-width)] transition-[top,right,bottom,left,transform] data-instant:transition-none motion-reduce:transition-none",
            TRAVEL
          )}
        >
          <PreviewCardPrimitive.Popup
            data-slot="preview-card-content"
            className={cn(
              "bg-popover text-popover-foreground shadow-popover relative h-[var(--popup-height,auto)] w-[var(--popup-width,auto)] origin-(--transform-origin) overflow-clip rounded-2xl outline-none",
              "transition-[width,height,opacity,scale] data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-150 data-instant:transition-none data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:transition-none",
              TRAVEL,
              className
            )}
          >
            <PreviewCardPrimitive.Viewport
              className={cn(
                "relative size-full overflow-clip",
                // The outgoing card stays pinned at its own size while the
                // popup resizes around the incoming one.
                "[&_[data-previous]]:absolute [&_[data-previous]]:inset-x-0 [&_[data-previous]]:top-0",
                "[&_[data-current]]:transition-[translate,opacity,filter] [&_[data-previous]]:transition-[translate,opacity,filter]",
                "[&_[data-current]]:duration-300 [&_[data-previous]]:duration-300",
                "[&_[data-current]]:ease-[cubic-bezier(0.22,1,0.36,1)] [&_[data-previous]]:ease-[cubic-bezier(0.22,1,0.36,1)]",
                "[&_[data-current][data-starting-style]]:opacity-0 [&_[data-current][data-starting-style]]:blur-[2px] [&_[data-previous][data-ending-style]]:opacity-0 [&_[data-previous][data-ending-style]]:blur-[2px]",
                "data-[activation-direction~='left']:[&_[data-current][data-starting-style]]:-translate-x-6 data-[activation-direction~='left']:[&_[data-previous][data-ending-style]]:translate-x-6",
                "data-[activation-direction~='right']:[&_[data-current][data-starting-style]]:translate-x-6 data-[activation-direction~='right']:[&_[data-previous][data-ending-style]]:-translate-x-6",
                "[[data-instant]_&_[data-current]]:transition-none [[data-instant]_&_[data-previous]]:transition-none",
                "motion-reduce:[&_[data-current]]:transition-none motion-reduce:[&_[data-previous]]:transition-none"
              )}
            >
              {payload}
            </PreviewCardPrimitive.Viewport>
          </PreviewCardPrimitive.Popup>
        </PreviewCardPrimitive.Positioner>
      </PreviewCardPrimitive.Portal>
    )}
  </PreviewCardPrimitive.Root>
);

export type { PreviewCardHandle };

export { createPreviewCardHandle, PreviewCardTrigger, SharedPreviewCard };
