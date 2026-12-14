import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function InlineCitation({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("group inline items-center gap-1", className)} {...props} />;
}

export function InlineCitationText({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("transition-colors group-hover:bg-accent", className)} {...props} />;
}

export function InlineCitationQuote({ children, className, ...props }: ComponentProps<"blockquote">) {
  return (
    <blockquote
      className={cn("border-muted border-l-2 pl-3 text-sm italic text-muted-foreground", className)}
      {...props}
    >
      {children}
    </blockquote>
  );
}
