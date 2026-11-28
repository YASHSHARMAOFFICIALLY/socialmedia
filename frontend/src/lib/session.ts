"use client";

import { useSyncExternalStore } from "react";
import { apiUrl } from "./site";

// Who is signed in, asked once per page load and shared by every component that needs it.
// undefined = still asking, null = signed out (also when the API cannot be reached).
// The session itself stays in Better Auth's httpOnly cookie.
export type SignedInUser = { label: string };

let user: SignedInUser | null | undefined;
let requested = false;
const listeners = new Set<() => void>();

function publish(next: SignedInUser | null) {
  user = next;
  listeners.forEach((notify) => notify());
}

async function load() {
  try {
    const response = await fetch(`${apiUrl}/api/auth/get-session`, { credentials: "include" });
    if (!response.ok) {
      publish(null);
      return;
    }
    const data: { user?: { username?: string; email?: string } } | null = await response.json();
    const label = data?.user?.username ?? data?.user?.email;
    publish(label ? { label } : null);
  } catch {
    publish(null);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!requested) {
    requested = true;
    void load();
  }
  return () => {
    listeners.delete(listener);
  };
}

export function useSignedInUser() {
  return useSyncExternalStore(
    subscribe,
    () => user,
    () => undefined,
  );
}

/** Ends the session, then reloads so every part of the page agrees. False if the API refused. */
export async function signOut(): Promise<boolean> {
  try {
    const response = await fetch(`${apiUrl}/api/auth/sign-out`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (!response.ok) {
      return false;
    }
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}
