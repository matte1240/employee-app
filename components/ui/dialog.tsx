"use client";

import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import {
  HTMLAttributes,
  ReactNode,
  useEffect,
  useRef,
} from "react";
import { Button } from "@/components/ui/button";

export type DialogSize = "sm" | "md" | "lg";

const sizeClasses: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size?: DialogSize;
  children: ReactNode;
  className?: string;
}

/**
 * Modal dialog built on the native <dialog> element: focus trap, Escape
 * handling, top layer and aria-modal come for free.
 */
function Dialog({
  open,
  onOpenChange,
  size = "md",
  children,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) {
    // Render nothing when closed so mount/unmount keeps form state fresh.
    return null;
  }

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      onCancel={(e) => {
        e.preventDefault();
        onOpenChange(false);
      }}
      onClick={(e) => {
        // Click on the backdrop (the dialog element itself, not its children)
        if (e.target === ref.current) onOpenChange(false);
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-lg border border-border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-transparent",
        "animate-in fade-in-0 zoom-in-95 duration-150",
        sizeClasses[size],
        className
      )}
    >
      <div className="max-h-[85vh] overflow-y-auto scrollbar-thin p-6">
        {children}
      </div>
    </dialog>
  );
}

function DialogHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mb-4 flex flex-col gap-1.5 pr-8", className)}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn("text-lg font-semibold leading-none", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)} {...props} />
  );
}

function DialogFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  );
}

function DialogClose({ onClose }: { onClose: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClose}
      aria-label="Chiudi"
      className="absolute right-4 top-4 h-7 w-7 text-muted-foreground"
    >
      <X />
    </Button>
  );
}

export {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
};
