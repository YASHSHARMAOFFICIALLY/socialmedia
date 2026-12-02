"use client";

import { createContext, useContext, type ReactNode } from "react";
import { Toaster, usePromiseToast, type PromiseToaster } from "@/components/kokonutui/promise-toast";
import { ApiError } from "./api";

// One toast stack for the app (Kokonut promise-toast): every action shows loading, then done or the
// server's reason, with Retry built in. Pages call useToast().show(task, { loading, success, error }).

const ToastContext = createContext<PromiseToaster | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const toaster = usePromiseToast();
  return (
    <ToastContext.Provider value={toaster}>
      {children}
      {/* Only while there are toasts: the stack's box would otherwise block clicks in that corner. */}
      {toaster.toasts.length > 0 && (
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 w-[min(360px,calc(100vw-2rem))] *:pointer-events-auto">
        <Toaster toaster={toaster} />
      </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): PromiseToaster {
  const toaster = useContext(ToastContext);
  if (!toaster) {
    throw new Error("useToast needs ToastProvider (DashboardShell renders it)");
  }
  return toaster;
}

/** The error line for a toast: the API's own message when there is one. */
export function errorLines(title: string) {
  return (e: unknown): [string, string] => {
    const reason = e instanceof ApiError ? e.message : "Something went wrong. Try again.";
    return [title, reason];
  };
}
