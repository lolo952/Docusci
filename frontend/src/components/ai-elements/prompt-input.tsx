import { CornerDownLeftIcon, LoaderCircleIcon, SquareIcon, XIcon } from "lucide-react";
import {
  forwardRef,
  type ComponentProps,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
} from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type ChatStatus = "submitted" | "streaming" | "ready" | "error";

export function PromptInput({
  className,
  onSubmit,
  ...props
}: Omit<HTMLAttributes<HTMLFormElement>, "onSubmit"> & {
  onSubmit: (message: { text: string }, event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form
      className={cn(
        "border-input bg-background shadow-xs relative flex w-full flex-col rounded-md border outline-none",
        "has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot=input-group-control]:focus-visible]:ring-[3px]",
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onSubmit({ text: String(data.get("message") ?? "") }, event);
      }}
      {...props}
    />
  );
}

export const PromptInputTextarea = forwardRef<
  HTMLTextAreaElement,
  ComponentProps<typeof Textarea>
>(function PromptInputTextarea({ className, onKeyDown, ...props }, ref) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const form = event.currentTarget.form;
    const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!submit?.disabled) form?.requestSubmit();
  }
  return (
    <Textarea
      ref={ref}
      data-slot="input-group-control"
      name="message"
      className={cn(
        "field-sizing-content max-h-48 min-h-16 flex-1 resize-none rounded-none border-0 bg-transparent py-3 shadow-none focus-visible:ring-0",
        className,
      )}
      onKeyDown={handleKeyDown}
      {...props}
    />
  );
});

export function PromptInputFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex h-auto w-full items-center justify-between gap-1 px-3 pb-3 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export function PromptInputSubmit({
  className,
  status = "ready",
  onStop,
  onClick,
  children,
  ...props
}: ComponentProps<typeof Button> & { status?: ChatStatus; onStop?: () => void }) {
  const isGenerating = status === "submitted" || status === "streaming";
  const icon =
    status === "submitted" ? (
      <LoaderCircleIcon className="size-4 animate-spin" />
    ) : status === "streaming" ? (
      <SquareIcon className="size-4" />
    ) : status === "error" ? (
      <XIcon className="size-4" />
    ) : (
      <CornerDownLeftIcon className="size-4" />
    );
  return (
    <Button
      aria-label={isGenerating ? "Stop" : "Submit"}
      className={cn("size-8 rounded-md p-0", className)}
      onClick={(event) => {
        if (isGenerating && onStop) {
          event.preventDefault();
          onStop();
        }
        onClick?.(event);
      }}
      size="icon-sm"
      type={isGenerating && onStop ? "button" : "submit"}
      {...props}
    >
      {children ?? icon}
    </Button>
  );
}
