"use client";

import { useSyncExternalStore } from "react";
import { apiUrl } from "./site";

// Who is signed in, asked once per page load and shared by every component that needs it.
// undefined = still asking, null = signed out (also when the API cannot be reached).
// The session itself stays in Better Auth's httpOnly cookie.
export type SignedInUser = { label: string };

// The real session cookie is httpOnly and belongs to the API host, so this site can't see it. A
// readable hint cookie on this site says "this browser signed in", and the session is only asked
// for when the hint is there: get-session took 2.1 s, and almost every visitor is signed out.
// /login and /signup always ask (they need the answer, and they repair a missing hint, e.g. after
// a sign-in from an email link). A wrong hint costs one request and is then cleared.
const HINT = "pr_signed_in";
const HINT_MAX_AGE_S = 60 * 60 * 24 * 30;
const ALWAYS_ASK = ["/login", "/signup"];

/** Call right before a sign-in redirect, so the next page asks who is signed in. */
export function markSignedIn() {
  document.cookie = `${HINT}=1; Path=/; Max-Age=${HINT_MAX_AGE_S}; SameSite=Lax; Secure`;
}

function clearHint() {
  document.cookie = `${HINT}=; Path=/; Max-Age=0; SameSite=Lax; Secure`;
}

function shouldAsk() {
  const hinted = document.cookie.split("; ").some((c) => c.startsWith(`${HINT}=`));
  return hinted || ALWAYS_ASK.includes(window.location.pathname);
}

let user: SignedInUser | null | undefined;
let requested = false;
const listeners = new Set<() => void>();

function publish(next: SignedInUser | null) {
  if (next) {
    markSignedIn();
  } else {
    clearHint();
  }
  user = next;
  listeners.forEach((notify) => notify());
}

async function load() {
  if (!shouldAsk()) {
    publish(null);
    return;
  }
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
    clearHint();
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}
