"use client";

import { useSyncExternalStore } from "react";
import { useApi } from "./api";

export type Workspace = { id: string; name: string; kind: string };

// The chosen workspace is remembered per browser. ponytail: localStorage, not the URL, so every
// dashboard link stays short; move it into the path if people need to share workspace links.
const KEY = "pr_workspace";
const listeners = new Set<() => void>();

function readChoice(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function chooseWorkspace(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // storage blocked: the choice lasts until reload
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** Every workspace the user belongs to, and the one in use (the saved choice, else the first). */
export function useWorkspaces() {
  const list = useApi<Workspace[]>("/workspaces?limit=100");
  const saved = useSyncExternalStore(subscribe, readChoice, () => null);
  const workspaces = list.data ?? [];
  const current = workspaces.find((w) => w.id === saved) ?? workspaces[0] ?? null;
  return { ...list, workspaces, current };
}
