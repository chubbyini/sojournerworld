"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

interface OverlayDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  reducedMotion: boolean;
  children: ReactNode;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function OverlayDialog({
  open,
  onClose,
  title,
  subtitle,
  reducedMotion,
  children,
}: OverlayDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const dialogEl = dialogRef.current;
    const focusables = dialogEl
      ? Array.from(dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      : [];
    if (focusables.length > 0) {
      focusables[0].focus();
    } else {
      dialogEl?.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const items = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (items.length === 0) {
          event.preventDefault();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="overlay-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070d18]/65 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--pan)] p-6 text-[var(--ink)] shadow-xl sm:p-8"
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: "scale(0.96)" }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, transform: "scale(1)" }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: "scale(0.96)" }
            }
            transition={{ duration: 0.24, ease: EASE_OUT }}
          >
            <div className="mb-4">
              {subtitle ? (
                <p className="mb-1 text-xs font-semibold text-[var(--brass)]">
                  {subtitle}
                </p>
              ) : null}
              <h2
                id={titleId}
                className="font-[family-name:var(--font-display)] text-2xl leading-snug text-[var(--ink)] sm:text-3xl"
              >
                {title}
              </h2>
            </div>
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
