"use client";

import { createElement } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePrefersHoverPointer } from "@/hooks/use-prefers-hover-pointer";
import { cn } from "@/lib/utils";

const tooltipContentClass = "max-w-xs whitespace-pre-wrap break-words text-left";

/** Match `TooltipContent` in `@/components/ui/tooltip` (slate-900 panel). */
const popoverContentClass =
  "max-w-xs whitespace-pre-wrap break-words rounded-md border-0 bg-slate-900 px-3 py-1.5 text-left text-xs text-slate-50 shadow-md";

type SalesSessionNotesTruncatedPreviewProps = {
  full: string;
  display: string;
  truncated: boolean;
  /** Static element when not truncated, or hover trigger wrapper. */
  element?: "span" | "p";
  triggerClassName: string;
};

export function SalesSessionNotesTruncatedPreview({
  full,
  display,
  truncated,
  element = "span",
  triggerClassName,
}: SalesSessionNotesTruncatedPreviewProps) {
  const prefersHover = usePrefersHoverPointer();

  if (!truncated || !full) {
    return createElement(element, { className: triggerClassName }, display);
  }

  if (prefersHover) {
    return (
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            {createElement(
              element,
              { className: cn("min-w-0", triggerClassName) },
              display,
            )}
          </TooltipTrigger>
          <TooltipContent side="top" className={tooltipContentClass}>
            {full}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="View full session notes"
          className={cn(
            "min-w-0 border-0 bg-transparent p-0 text-left font-inherit text-inherit",
            triggerClassName,
          )}
        >
          {display}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className={popoverContentClass}>
        {full}
      </PopoverContent>
    </Popover>
  );
}
